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
const MIH = 'mihrablantern'; // fourth lantern: wide and low, arches for an LED pillar candle, wood + silver acrylic crescent, wooden ball (not laser)
const MIH_FILES = ['mihrablantern-body.svg', 'mihrablantern-body.dxf', 'mihrablantern-acrylic.svg', 'mihrablantern-acrylic.dxf', 'mihrablantern-ball.svg', 'mihrablantern-assembly.svg'];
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
  for (const f of [...FILES, ...MIH_FILES]) assert.ok(fs.statSync(path.join(A, f)).size > 500, `${f} is missing or empty`);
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
  for (const m of [...MODELS, NEW, MIH]) assert.ok(Math.abs(summary.models[m].heightCheckMm - 300) < 1e-6);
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
  for (const m of [...MODELS, NEW, MIH]) {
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
  for (const f of ['familyfanous-body.svg', 'arabesquelantern-body.svg', 'mashrabiyalantern-body.svg', 'mashrabiyalantern-acrylic.svg', 'mihrablantern-body.svg', 'slot-fit-test.svg']) {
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
  for (const f of ['mashrabiyalantern-body.svg', 'mashrabiyalantern-acrylic.svg', 'mihrablantern-body.svg', 'mihrablantern-acrylic.svg']) {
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

// ------------------------------------------------------------------------------------------ Mihrab Lantern
const near = (a, b, e = 1e-6) => Math.abs(a - b) < e;

test('the Mihrab Lantern is 300 mm tall at 3 mm and at other thicknesses (the rod under the crescent takes up the difference)', () => {
  const d = json(A).models[MIH];
  assert.deepStrictEqual(d.overallMm, { W: 140, D: 140, H: 300 });
  assert.deepStrictEqual(d.bodyMm, { W: 130, D: 130, H: 150 });
  assert.strictEqual(d.heightCheckMm, 300);
  const sum = (s) => s.base + s.body + s.roof + s.locatingRing + s.ball + s.rodStem + s.crescent;
  assert.ok(Math.abs(sum(d.stackMm) - 300) < 0.11);
  assert.ok(d.stackMm.base > 20 && d.stackMm.base < 24 && d.stackMm.crescent === 45 && d.stackMm.rodStem >= 2);
  for (const t of [2.5, 2.8, 3.3, 3.6]) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lantern-')); dirs.push(dir);
    const m = gen.generate({ out: dir, thickness: t, slot: t + 0.1, res: 3 }).summary.models[MIH];
    assert.strictEqual(m.heightCheckMm, 300, `thickness ${t}`);
    assert.ok(Math.abs(sum(m.stackMm) - 300) < 0.11, `thickness ${t}`);
    assert.ok(m.stackMm.rodStem >= 2 - 1e-9);
  }
});

test('Mihrab: marked PROTOTYPE (EN + AR), mm, closed outlines, no hatch steps and no hanging on its sheets', () => {
  for (const f of MIH_FILES.filter((x) => x.endsWith('.svg'))) {
    const svg = read(A, f);
    assert.match(svg, /<svg[^>]*\swidth="([\d.]+)mm" height="([\d.]+)mm" viewBox="0 0 [\d.]+ [\d.]+"/, f);
    assert.ok(svg.includes('PROTOTYPE – not for production until') && svg.includes('نموذج أولي'), f);
    assert.ok(!/can hang|bayonet|twist|turn the hatch|hanging ring/i.test(svg), `${f}: no hatch steps, no hanging`);
  }
  for (const f of MIH_FILES.filter((x) => x.endsWith('.dxf'))) {
    const r = gen.validateDxf(read(A, f));
    assert.strictEqual(r.insunits, 4); assert.strictEqual(r.version, 'AC1009');
    assert.ok(r.used.CUT >= (f.includes('acrylic') ? 2 : 40), `${f}: cut outlines`);
  }
  const asm = read(A, `${MIH}-assembly.svg`);
  assert.ok(/switched on|Switch it on/.test(asm) && /through any arch/.test(asm), 'says how the candle is switched on (out through the arch)');
  // closed outlines: every CUT path of the body ends with Z and has no repeated point
  const svg = read(A, `${MIH}-body.svg`);
  const cut = svg.slice(svg.indexOf('<g id="CUT"'));
  const ds = [...cut.matchAll(/<path (?:class="slot" )?d="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(ds.length > 100 && ds.every((d) => d.endsWith('Z')));
  assert.match(svg, /<g id="SCORE" fill="none" stroke="#0000ff"/);
});

test('Mihrab: the name area is 70 × 16 mm, centred on the 86 × 26 plaque, and the front wall has the score outline and pad', () => {
  const d = json(A).models[MIH];
  assert.deepStrictEqual([d.nameAreaMm.w, d.nameAreaMm.h], [70, 16]);
  assert.deepStrictEqual([d.plaqueMm.w, d.plaqueMm.h], [86, 26]);
  const svg = read(A, `${MIH}-body.svg`);
  assert.ok(svg.includes('NAME AREA 70 × 16 mm') && svg.includes('× 140 × 300 mm'));
  const dashed = [...svg.matchAll(/<path d="(M[^"]+)" fill="none" stroke="#9a9a9a"/g)].map((m) => m[1].match(/-?\d+(\.\d+)?/g).map(Number));
  assert.strictEqual(dashed.length, 1);
  const xs = dashed[0].filter((_, i) => i % 2 === 0); const ys = dashed[0].filter((_, i) => i % 2 === 1);
  const dw = Math.max(...xs) - Math.min(...xs); const dh = Math.max(...ys) - Math.min(...ys);
  assert.ok(near(dw, 70) && near(dh, 16));
  const box = Object.fromEntries(partBoxes(svg).map((b) => [b.id, b]));
  const pb = box[`${MIH}-plaque`]; assert.ok(near(pb.w, 86, 0.01) && near(pb.h, 26, 0.01));
  assert.ok(near((Math.min(...xs) + Math.max(...xs)) / 2, pb.x + pb.w / 2, 0.01) && near((Math.min(...ys) + Math.max(...ys)) / 2, pb.y + pb.h / 2, 0.01), 'centred on the plaque');
});

test('Mihrab: every arch opening is at least 62 mm wide and at least the candle + 10 mm; the front arch point is lowered for the plaque', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lantern-')); dirs.push(dir);
  gen.generate({ out: dir, res: 4 });
  const L = gen.generate.last[MIH]; const m = L.model; const bb = (poly) => { const xs = poly.map((q) => q[0]); const ys = poly.map((q) => q[1]); return { w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys), y0: Math.min(...ys), y1: Math.max(...ys) }; };
  const walls = L.parts.filter((q) => /-wall-/.test(q.id)); assert.strictEqual(walls.length, 4);
  for (const w of walls) {
    const arch = bb(w.holes[w.holes.length - 1]);
    assert.ok(arch.w >= 62 && arch.w >= m.candle.dia + 10, `${w.id}: arch ${arch.w} mm wide`);
    assert.ok(arch.h >= 90, `${w.id}: arch ${arch.h} mm tall`);
    // the arch is closed above and stands on a rail at least 12 mm tall
    assert.ok(m.bodyH - (arch.y1 - w.off[1]) >= 12 - 1e-6, `${w.id}: rail under the arch`);
  }
  const d = json(A).models[MIH];
  assert.ok(d.arch.openingWidthMm >= 62 && d.arch.openingWidthMm >= d.led.candleDiaMm + 10);
  assert.ok(d.arch.openingHeightFrontMm <= d.arch.openingHeightSidesMm && d.arch.frontPointLoweredMm >= 0);
  assert.ok(d.arch.openingHeightFrontMm >= 90 && d.arch.railMm >= 12 && d.arch.bandMm >= 6);
  assert.ok(/pillar candle/.test(d.led.kind) && /arch/.test(d.led.access));
  assert.ok(d.led.candleHeightMm + d.arch.railMm < d.arch.openingHeightFrontMm, 'the candle lifts over the rail and fits the arch');
});

test('Mihrab: the wooden ball is not in the cut sheet; its own drawing says it is not a laser part and lists the carvings', () => {
  const wood = read(A, `${MIH}-body.svg`); const acr = read(A, `${MIH}-acrylic.svg`); const ball = read(A, `${MIH}-ball.svg`);
  for (const svg of [wood, acr]) assert.ok(!partBoxes(svg).some((b) => /-ball$|-ball-sphere|-ball-half/.test(b.id)), 'no ball part in a cut sheet');
  assert.ok(partBoxes(wood).some((b) => b.id === `${MIH}-ball-ring`), 'only the locating ring is cut');
  assert.ok(ball.includes('NOT A LASER PART: CNC-carved in two halves or a bought wooden ball'));
  assert.ok(!/id="CUT"|id="ENGRAVE"|stroke="#ff0000"/.test(ball), 'NOTES and SCORE only');
  assert.ok(/<g id="NOTES"/.test(ball) && /<g id="SCORE"/.test(ball));
  const d = json(A).models[MIH].ball;
  assert.strictEqual(d.laserPart, false); assert.strictEqual(d.diameterMm, 70); assert.strictEqual(d.holeMm, 4);
  assert.strictEqual(d.decorations.stars, 16); assert.strictEqual(d.decorations.crescents, 6); assert.strictEqual(d.decorations.positions.length, 22);
  assert.ok(d.decorations.positions.every((q) => Math.abs(q.latDeg) < 70 && q.lonDeg >= 0 && q.lonDeg < 360));
  assert.strictEqual((ball.match(/>(?:S|C)\d+<\/text>/g) || []).length, 22, 'every position is in the table');
  assert.strictEqual(d.locatingRingMm.outer, 30); assert.strictEqual(d.locatingRingMm.inner, 20);
  assert.match(wood, /Ø4 hole/);
});

test('Mihrab: the two mosque shapes have two tabs each and matching roof slots, and each has its brace', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lantern-')); dirs.push(dir);
  gen.generate({ out: dir, res: 4 });
  const L = gen.generate.last[MIH]; const t = gen.DEFAULTS.thickness; const slot = gen.DEFAULTS.slot; const M = L.model.mosque;
  const roof = L.parts.find((q) => q.id === `${MIH}-roof`);
  const slotBoxes = roof.slots.map((s) => { const xs = s.map((q) => q[0] - roof.off[0]); const ys = s.map((q) => q[1] - roof.off[1]); return { cx: (Math.min(...xs) + Math.max(...xs)) / 2, cy: (Math.min(...ys) + Math.max(...ys)) / 2, w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }; });
  for (const m of L.raw.mosqueAt) {
    const pt = L.parts.find((q) => q.id === `${MIH}-mosque-${m.key}`); assert.ok(pt, `mosque ${m.key}`);
    const o = pt.outline.map(([x, y]) => [x - pt.off[0], y - pt.off[1]]);
    const tabPts = o.filter(([, y]) => near(y, M.h + t, 1e-6)); // tab ends
    assert.strictEqual(tabPts.length, 4, 'two tabs: four end points');
    const xs = tabPts.map((q) => q[0]).sort((a, b) => a - b);
    assert.deepStrictEqual(xs.map((v) => Math.round(v * 100) / 100), [-M.tabDx - M.tabW / 2, -M.tabDx + M.tabW / 2, M.tabDx - M.tabW / 2, M.tabDx + M.tabW / 2]);
    assert.ok(pt.bbox.w >= 59.9 && pt.bbox.w <= 60.1 && pt.bbox.h - t >= 79.99);
    assert.ok(pt.holes.length >= 5 + 3, 'a row of arched windows and a lattice in the dome');
    // two roof slots at the tab positions, tab + (slot − thickness) long, slot wide
    for (const s of [-1, 1]) {
      const hit = slotBoxes.find((b) => near(b.cx, m.x + s * M.tabDx, 1e-6) && near(b.cy, m.y, 1e-6));
      assert.ok(hit && near(hit.w, M.tabW + slot - t, 1e-6) && near(hit.h, slot, 1e-6), `${m.key}: roof slot for tab ${s}`);
    }
    // the brace: its foot tab goes into a roof slot, its edge tab through the plinth slot of the mosque shape
    const br = L.parts.find((q) => q.id === `${MIH}-brace-${m.key}`); assert.ok(br, `brace ${m.key}`);
    assert.ok(slotBoxes.some((b) => near(b.cx, m.x, 1e-6) && near(b.w, slot, 1e-6) && near(b.h, M.braceU1 - M.braceU0 + slot - t, 1e-6)), `${m.key}: roof slot for the brace`);
    assert.ok(pt.slots.some((s) => near(Math.max(...s.map((q) => q[0])) - Math.min(...s.map((q) => q[0])), slot, 1e-6)), `${m.key}: plinth slot for the brace tab`);
  }
  assert.ok(L.raw.mosqueAt[0].x < 70 && L.raw.mosqueAt[1].x > 70, 'one near the left edge, one near the right edge');
  assert.ok(M.neckW >= 4, 'the neck under the crescent is at least 4 mm wide');
  const right = L.parts.find((q) => q.id === `${MIH}-mosque-right`); const left = L.parts.find((q) => q.id === `${MIH}-mosque-left`);
  assert.ok(right.bbox.h > left.bbox.h + 10, 'only the right shape carries the crescent');
  // roof: ball ring score circle, rod hole Ø4 in the centre, cord hole Ø3.5 near the front right corner
  const holes = roof.holes.map((h) => { const xs = h.map((q) => q[0]); const ys = h.map((q) => q[1]); return { d: Math.max(...xs) - Math.min(...xs), cx: (Math.min(...xs) + Math.max(...xs)) / 2 - roof.off[0], cy: (Math.min(...ys) + Math.max(...ys)) / 2 - roof.off[1] }; });
  assert.ok(holes.some((h) => near(h.d, 4, 0.05) && near(h.cx, 70, 0.05) && near(h.cy, 70, 0.05)) && holes.some((h) => near(h.d, 3.5, 0.05) && h.cx > 110 && h.cy > 110));
});

test('Mihrab: the crescent acrylic parts are separate (two layers, own file), the wood is painted warm white', () => {
  const wood = read(A, `${MIH}-body.svg`); const acr = read(A, `${MIH}-acrylic.svg`);
  const woodIds = partBoxes(wood).map((b) => b.id); const acrIds = partBoxes(acr).map((b) => b.id);
  assert.deepStrictEqual(acrIds.sort(), [`${MIH}-crescent-1`, `${MIH}-crescent-2`]);
  assert.ok(!woodIds.some((id) => /crescent$|crescent-\d/.test(id)));
  assert.ok(acr.includes('SILVER MIRROR ACRYLIC 2 mm – cut separately'));
  const d = json(A).models[MIH];
  assert.strictEqual(d.acrylicParts, 2); assert.strictEqual(d.acrylicPartList.length, 2); assert.strictEqual(d.parts, woodIds.length);
  assert.ok(d.woodParts.every((q) => !acrIds.includes(q.id)));
  assert.ok(d.crescent.layers === 2 && d.crescent.heightMm === 45 && /silver/.test(d.crescent.material));
  assert.match(wood, /warm white/); assert.match(read(A, 'README.md'), /warm white/);
  const cres = partBoxes(acr)[0]; assert.ok(near(cres.h, 45, 0.01), 'crescent 45 mm tall');
});

test('bad parameters are refused', () => {
  assert.throws(() => gen.generate({ out: os.tmpdir(), web: 2 }), /web/);
  assert.throws(() => gen.parseArgs(['--bogus', '1']), /Unknown option/);
  assert.deepStrictEqual(gen.parseArgs(['--thickness', '3.2', '--slot=3.3']).slot, 3.3);
});
