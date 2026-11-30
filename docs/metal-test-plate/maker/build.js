'use strict';
// The workshop test plate, version 2 (owner, 30 Nov 2026): what the laser workshop can cut in 1.5 mm steel, from the
// safe 2 mm limits down to 1 mm and below, with real lettering made as the site makes it. Writes to ./out:
// ebda3-test-plate-v2.dxf / .svg / .pdf, preview.png, README.txt, and the zip of them.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const serve = require('./serve');
const laser = require('/home/user/test/src/laser');

const OUT = path.join(__dirname, 'out');
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const PW = 340;
const PH = 320;
const r3 = (v) => Math.round(v * 1000) / 1000;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const circle = (cx, cy, r, n = 72) => Array.from({ length: n }, (_, i) => [r3(cx + r * Math.cos((2 * Math.PI * i) / n)), r3(cy + r * Math.sin((2 * Math.PI * i) / n))]);
const labels = []; // { t, x, y, anchor, size, color }
const L = (t, x, y, o = {}) => labels.push({ t, x, y, ...o });

// ---- Rows 1 to 6: the first test sheet's parts, exactly (src/metal-pack.js testSheet, 200 × 150 mm corner) ----
const old = fs.readFileSync(path.join(__dirname, '..', 'metal', 'testcut', 'files', 'test-cut.svg'), 'utf8');
const oldInside = old.split('<g id="INSIDE">')[1].split('</g>')[0];
const parseD = (d) => d.split('M').filter((s) => s.trim()).map((seg) => {
  const nums = seg.replace(/Z/gi, '').split(/[LMlm\s,]+/).filter(Boolean).map(Number);
  const pts = [];
  for (let i = 0; i + 1 < nums.length; i += 2) pts.push([nums[i], nums[i + 1]]);
  return pts;
});
const inside = [...oldInside.matchAll(/ d="([^"]+)"/g)].flatMap((m) => parseD(m[1]));
const WIDTHS = [0.8, 1, 1.25, 1.5, 2, 2.5, 3];
WIDTHS.forEach((w, i) => {
  const x = 18 + (i * (190 - 18 - 8 - 10)) / 6 + 0;
  void x;
});
// (their numbers, as on the first sheet)
for (let i = 0; i < 7; i++) {
  const cx = 18 + i * ((182 - 18) / 6);
  L(`1.${i + 1}`, cx, 40);
  L(`2.${i + 1}`, cx, 70);
  L(`3.${i + 1}`, cx, 90);
}
[['4.1', 34, 101], ['4.2', 94, 101], ['4.3', 158, 101], ['5.2', 94, 114], ['5.3', 158, 114], ['6.2', 94, 127], ['6.3', 158, 127]].forEach(([t, x, y]) => L(t, x, y, { anchor: 'start' }));

// ---- 12: long bars standing in a tall window (alifs and lams), 0.8 to 3 mm wide, 106 mm long ----
{
  const x0 = 286; const x1 = 334; const y0 = 12; const y1 = 118;
  const ws = [0.8, 1, 1.25, 1.5, 2, 3];
  const gap = (x1 - x0 - ws.reduce((a, b) => a + b, 0)) / (ws.length + 1);
  let x = x0;
  ws.forEach((w, i) => {
    inside.push(rect(r3(x), y0, r3(x + gap), y1));
    x += gap;
    L(`12.${i + 1}`, x + w / 2, y1 + 5, { size: 2.6 });
    x += w;
  });
  inside.push(rect(r3(x), y0, x1, y1));
}

// ---- 13: hanging holes Ø4, Ø5, Ø6 in a 16 mm band, as on the frame ----
{
  const bandTop = 92;
  inside.push(rect(204, bandTop - 10, 280, bandTop));
  inside.push(rect(204, bandTop + 16, 280, bandTop + 26));
  [[218, 4], [242, 5], [266, 6]].forEach(([x, d], i) => {
    inside.push(circle(x, bandTop + 8, d / 2));
    L(`13.${i + 1}`, x, bandTop + 8 - d / 2 - 1.5, { color: '#ffffff', size: 2.8 });
  });
}

// ---- 14: sharp steel tips (30°, 45°, 60°) pointing into a window, and sharp V notches cut into the steel ----
{
  const x0 = 204; const x1 = 334; const y0 = 126; const y1 = 148;
  const tip = 12; const notch = 6;
  const pts = [[x0, y0]];
  [[220, 30], [242, 45], [266, 60]].forEach(([cx, deg], i) => {
    const half = tip * Math.tan(((deg / 2) * Math.PI) / 180);
    pts.push([r3(cx - half), y0], [cx, y0 + tip], [r3(cx + half), y0]);
    L(`14.${i + 1}`, cx, y0 + tip + 4, { size: 2.6 });
  });
  pts.push([x1, y0], [x1, y1]);
  [[322, 30], [304, 45], [286, 60]].forEach(([cx, deg], i) => {
    const half = notch * Math.tan(((deg / 2) * Math.PI) / 180);
    pts.push([r3(cx + half), y1], [cx, y1 + notch], [r3(cx - half), y1]);
    L(`14.${6 - i}`, cx, y1 - 2, { size: 2.6 });
  });
  pts.push([x0, y1]);
  inside.push(pts);
}

// ---- 15: dots of 2, 3 and 4 mm held by links of 1 mm and 0.8 mm (the first sheet stops at 1.5 mm) ----
{
  const LINK_LEN = 3; const MARGIN = 3;
  const cols = [[290, 1], [312, 0.8]];
  const rows = [[204, 2], [224, 3], [244, 4]];
  cols.forEach(([px, lw], ci) => {
    rows.forEach(([yc, d], ri) => {
      const r = d / 2; const h = lw / 2;
      const dcx = px + LINK_LEN + r;
      const pw = LINK_LEN + d + MARGIN;
      const ph = d + 2 * MARGIN;
      const a = Math.asin(h / r);
      const pts = [[px, yc - ph / 2], [px + pw, yc - ph / 2], [px + pw, yc + ph / 2], [px, yc + ph / 2], [px, yc + h]];
      for (let k = 0; k <= 32; k++) {
        const th = Math.PI - a - ((2 * Math.PI - 2 * a) * k) / 32;
        pts.push([dcx + r * Math.cos(th), yc + r * Math.sin(th)]);
      }
      pts.push([px, yc - h]);
      inside.push(pts.map(([x, y]) => [r3(x), r3(y)]));
      L(`15.${ci * 3 + ri + 1}`, px + pw / 2, yc + ph / 2 + 3.6, { size: 2.6 });
    });
  });
}

// ---- 7 to 11: lettering in windows, made as the site makes it ----
const SAFE = { linkMm: 2.5, outline: true };
const FINE = { linkMm: 1, outline: false };
const NAME = 'عَائِلَةُ الشَّرِيفِ';
const PANGRAM = 'نص حكيم له سر قاطع وذو شأن عظيم\nمكتوب على ثوب أخضر ومغلف بجلد أزرق';
const family = (mode) => [
  { text: 'عائلة', font: 'El Messiri', weight: 700, sizeMm: 11, xMm: 38, yMm: 16, outline: mode.outline },
  { text: 'الشريف', font: 'Aref Ruqaa', weight: 700, sizeMm: 23, xMm: 38, yMm: 41, outline: mode.outline },
];
const WINDOWS = [
  { n: '7', x: 204, y: 12, wMm: 76, hMm: 62, linkMm: SAFE.linkMm, items: family(SAFE) },
  { n: '8', x: 204, y: 196, wMm: 76, hMm: 62, linkMm: FINE.linkMm, items: family(FINE) },
  { n: '9', x: 10, y: 158, wMm: 186, hMm: 74, linkMm: SAFE.linkMm, items: [{ text: NAME, font: 'Amiri', weight: 400, sizeMm: 38, xMm: 93, yMm: 37.5, outline: true }] },
  { n: '10', x: 10, y: 238, wMm: 186, hMm: 74, linkMm: FINE.linkMm, items: [{ text: NAME, font: 'Amiri', weight: 400, sizeMm: 38, xMm: 93, yMm: 37.5, outline: false }] },
  { n: '11', x: 204, y: 158, wMm: 130, hMm: 28, linkMm: FINE.linkMm, items: [{ text: PANGRAM, font: 'Amiri', weight: 400, sizeMm: 8.5, lineHeight: 1.0, xMm: 65, yMm: 14, outline: false }] },
];
const BORDER = 3;
const PPM = 12;

(async () => {
  const s = await serve();
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto(s.base + '/tp/render.html');
  await page.waitForFunction(() => window.ready);
  const report = [];
  for (const w of WINDOWS) {
    const r = await page.evaluate((x) => window.renderWindow(x), { wMm: w.wMm, hMm: w.hMm, border: BORDER, ppm: PPM, items: w.items, linkMm: w.linkMm });
    const png = Buffer.from(r.png.split(',')[1], 'base64');
    fs.writeFileSync(path.join(__dirname, `win-${w.n}.png`), png);
    const cut = await laser.metalCut(png, { widthMm: w.wMm + 2 * BORDER, heightMm: w.hMm + 2 * BORDER, holes: [] });
    const g = (id) => ((cut.svg.split(`<g id="${id}">`)[1] || '').split('</g>')[0]);
    const outs = [...g('OUTSIDE').matchAll(/ d="([^"]+)"/g)].flatMap((m) => parseD(m[1]));
    const ins = [...g('INSIDE').matchAll(/ d="([^"]+)"/g)].flatMap((m) => parseD(m[1]));
    const ox = w.x - BORDER; const oy = w.y - BORDER;
    for (const loop of ins) inside.push(loop.map(([x, y]) => [r3(x + ox), r3(y + oy)]));
    report.push({ n: w.n, links: r.bars, pieces: r.pieces, outside: outs.length, inside: ins.length });
    L(w.n, w.x + 3, w.y + 5, { anchor: 'start', size: 3.4, color: '#c2410c', bold: true });
  }
  console.log(JSON.stringify(report));
  if (report.some((x) => x.pieces !== 1 || x.outside !== 1)) throw new Error('a lettering window is not one piece');

  // ---- The plate ----
  const outside = [[[14, 0], [PW, 0], [PW, PH], [0, PH], [0, 14]]];
  const layers = [{ name: 'OUTSIDE', color: 1 }, { name: 'INSIDE', color: 5 }];
  const loops = [...outside.map((points) => ({ layer: 'OUTSIDE', points })), ...inside.map((points) => ({ layer: 'INSIDE', points }))];
  const { dxf } = laser.dxfOfLoops(PW, PH, layers, loops);
  const svg = laser.svgOfLayers(PW, PH, { OUTSIDE: outside, INSIDE: inside });
  fs.writeFileSync(path.join(OUT, 'ebda3-test-plate-v2.dxf'), dxf);
  fs.writeFileSync(path.join(OUT, 'ebda3-test-plate-v2.svg'), svg);
  const len = (p) => p.reduce((n, q, i) => n + Math.hypot(q[0] - p[(i + 1) % p.length][0], q[1] - p[(i + 1) % p.length][1]), 0);
  const cutM = [...outside, ...inside].reduce((n, p) => n + len(p), 0) / 1000;
  console.log('cut length m', cutM.toFixed(2), 'pierces', inside.length + 1);
  fs.writeFileSync(path.join(__dirname, 'plate.json'), JSON.stringify({ PW, PH, outside, inside, labels, cutM, pierces: inside.length + 1 }));
  await browser.close();
  s.close();
})().catch((e) => { console.error(e); process.exit(1); });
