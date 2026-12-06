'use strict';

// The vector reader (issue #352): SVG, DXF, PDF / AI and EPS → one model in mm (src/vector-read.js).
const test = require('node:test');
const assert = require('node:assert');
const zlib = require('zlib');
const PDFDocument = require('pdfkit');
const { readVector, bbox, toSvgPath } = require('../src/vector-read');
const { lzw, ascii85 } = require('../src/vector-pdf');
const { mtextPlain } = require('../src/vector-dxf');

const near = (a, b, tol = 0.01, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} ≈ ${b}`);
const boxNear = (box, [x0, y0, x1, y1], tol = 0.01) => {
  near(box.minX, x0, tol, 'minX');
  near(box.minY, y0, tol, 'minY');
  near(box.maxX, x1, tol, 'maxX');
  near(box.maxY, y1, tol, 'maxY');
};
const PT = 25.4 / 72;

// ---------- SVG ----------

const SVG_MM = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd">
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"
     xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" width="100mm" height="50mm" viewBox="0 0 100 50">
  <style><![CDATA[ .cut { stroke: #00f } /* blue */ ]]></style>
  <defs><circle id="dot" r="2" fill="lime"/></defs>
  <script>alert(1)</script>
  <g id="layer1" inkscape:label="Cut &amp; engrave" onclick="evil()">
    <rect x="10" y="5" width="20" height="10" fill="none" stroke="red" stroke-width="0.5"/>
    <path d="M40 10 a5 5 0 0 1 10 0 a5 5 0 0 1 -10 0z" fill="#000"/>
    <line class="cut" x1="0" y1="40" x2="100" y2="40" style="stroke-width:0.2"/>
    <use xlink:href="#dot" x="80" y="10"/>
    <use href="http://example.com/x.svg#a"/>
    <g transform="translate(60 20) scale(2)"><rect width="5" height="5" fill="blue" stroke="black" stroke-width="0.5"/></g>
    <rect x="1" y="1" width="2" height="2" style="display:none"/>
    <rect x="1" y="1" width="2" height="2" visibility="hidden"/>
    <rect x="1" y="1" width="2" height="2" opacity="0"/>
    <text x="10" y="45" font-size="4" font-family="'Cairo', sans-serif" text-anchor="middle" fill="red">مرحبا <tspan>بك</tspan></text>
  </g>
</svg>`;

test('SVG in mm: shapes, arcs, use, transforms, hidden elements, text, layer', async () => {
  const r = await readVector(Buffer.from(SVG_MM), 'svg');
  assert.strictEqual(r.format, 'svg');
  assert.strictEqual(r.unitsKnown, true);
  near(r.width, 100);
  near(r.height, 50);
  assert.deepStrictEqual(r.items.map((i) => i.id), ['p1', 'p2', 'p3', 'p4', 'p5']);
  const [rect, arcs, line, dot, group] = r.items;

  assert.strictEqual(rect.stroke, '#ff0000');
  assert.strictEqual(rect.fill, null);
  assert.strictEqual(rect.strokeWidth, 0.5);
  assert.strictEqual(rect.closed, true);
  assert.strictEqual(rect.layer, 'Cut & engrave');
  assert.strictEqual(toSvgPath(rect.d), 'M10 5L30 5L30 15L10 15Z');

  // two relative half-circle arcs: a closed circle of radius 5 around 45,10, filled black, as cubics
  assert.strictEqual(arcs.fill, '#000000');
  assert.strictEqual(arcs.stroke, null);
  assert.ok(arcs.d.every((c) => ['M', 'C', 'Z'].includes(c[0])));
  boxNear(bbox([arcs]), [40, 5, 50, 15]);
  assert.strictEqual(arcs.closed, true);

  assert.strictEqual(line.stroke, '#0000ff'); // from the <style> class
  assert.strictEqual(line.strokeWidth, 0.2); // from style=""
  assert.strictEqual(line.closed, false);
  assert.deepStrictEqual(line.d, [['M', 0, 40], ['L', 100, 40]]);

  assert.strictEqual(dot.fill, '#00ff00'); // <use> of a circle in <defs>
  boxNear(bbox([dot]), [78, 8, 82, 12]);

  assert.strictEqual(group.fill, '#0000ff');
  boxNear(bbox([group]), [60, 20, 70, 30]);
  near(group.strokeWidth, 1, 1e-9, 'stroke width scaled by the group');

  assert.strictEqual(r.texts.length, 1);
  const t = r.texts[0];
  assert.strictEqual(t.text, 'مرحبا بك');
  assert.strictEqual(t.rtl, true);
  assert.strictEqual(t.anchor, 'middle');
  assert.strictEqual(t.font, 'Cairo');
  assert.strictEqual(t.fill, '#ff0000');
  near(t.x, 10);
  near(t.y, 45);
  near(t.size, 4);
  assert.ok(r.warnings.some((w) => w.code === 'textNotOutlined' && w.count === 1));
  assert.ok(!r.warnings.some((w) => w.code === 'unitsGuessed'));
});

test('SVG in px with no units: 96 dpi and a unitsGuessed warning', async () => {
  const r = await readVector(Buffer.from('<svg width="96" height="48"><rect width="96" height="48" stroke="black" fill="none"/></svg>'), 'svg');
  assert.strictEqual(r.unitsKnown, false);
  near(r.width, 25.4);
  near(r.height, 12.7);
  assert.ok(r.warnings.some((w) => w.code === 'unitsGuessed' && w.dpi === 96));
  boxNear(bbox(r.items), [0, 0, 25.4, 12.7]);
});

test('Illustrator SVG: <style> classes, <switch> layer, its px read as points (72 dpi)', async () => {
  const svg = `<?xml version="1.0"?><!-- Generator: Adobe Illustrator 27.0.0, SVG Export Plug-In  -->
<svg version="1.1" id="Layer_1" xmlns="http://www.w3.org/2000/svg" x="0px" y="0px" viewBox="0 0 283.5 141.7">
<style type="text/css">.st0{fill:none;stroke:#FF0000;stroke-width:0.25;}.st1{fill:#1D1D1B;}</style>
<switch><foreignObject requiredExtensions="&ns_ai;" x="0" y="0" width="1" height="1"></foreignObject>
<g id="Cut" data-name="Cut line"><rect x="10" y="10" class="st0" width="100" height="50"/><circle class="st1" cx="200" cy="70" r="20"/></g></switch></svg>`;
  const r = await readVector(Buffer.from(svg), 'svg');
  assert.strictEqual(r.unitsKnown, false);
  assert.ok(r.warnings.some((w) => w.code === 'unitsGuessed' && w.dpi === 72));
  near(r.width, 283.5 * PT);
  assert.deepStrictEqual(r.items.map((i) => [i.stroke, i.fill, i.layer]), [['#ff0000', null, 'Cut line'], [null, '#1d1d1b', 'Cut line']]);
  near(r.items[0].strokeWidth, 0.25 * PT, 0.001);
  boxNear(bbox([r.items[0]]), [10 * PT, 10 * PT, 110 * PT, 60 * PT]);
});

test('SVG viewBox fitted (meet) into the page, path commands of every kind', async () => {
  // a 200 × 100 viewBox in a 100mm × 100mm page: scale 0.5, centred vertically (25 mm down)
  const svg = `<svg width="100mm" height="100mm" viewBox="0 0 200 100">
    <path d="M0,0H200V100H0Z" fill="none" stroke="#f00"/>
    <path d="m10 10 l10 0 10 0 v10 h-20 z m30 0 c5 0 5 10 10 10 s5-10 10-10 q5 0 5 5 t5 5 a5 5 0 1010 0" fill="none" stroke="rgb(0, 128, 0)"/>
  </svg>`;
  const r = await readVector(Buffer.from(svg), 'svg');
  boxNear(bbox([r.items[0]]), [0, 25, 100, 75]);
  assert.strictEqual(r.items[1].stroke, '#008000');
  assert.strictEqual(r.items[1].closed, false); // the second subpath is open
  const subs = r.items[1].d.filter((c) => c[0] === 'M').length;
  assert.strictEqual(subs, 2);
  const last = r.items[1].d[r.items[1].d.length - 1];
  // m30 0 from (10,10) → (40,10); c → (50,20); s → (60,10); q → (65,15); t → (70,20); a "1010 0" (large 1,
  // sweep 0, packed flags) → (80,20) in the viewBox → 40 mm, 25 + 10 mm
  near(last[5], 40);
  near(last[6], 35);
});

// ---------- DXF ----------

const dxf = (pairs) => `${pairs.map(([c, v]) => `${String(c).padStart(3)}\n${v}`).join('\n')}\n`;
const DXF = dxf([
  [0, 'SECTION'], [2, 'HEADER'], [9, '$ACADVER'], [1, 'AC1009'], [9, '$INSUNITS'], [70, 4], [0, 'ENDSEC'],
  [0, 'SECTION'], [2, 'TABLES'], [0, 'TABLE'], [2, 'LAYER'], [70, 1],
  [0, 'LAYER'], [2, 'CUT'], [70, 0], [62, 1], [6, 'CONTINUOUS'], [0, 'ENDTAB'], [0, 'ENDSEC'],
  [0, 'SECTION'], [2, 'BLOCKS'],
  [0, 'BLOCK'], [8, '0'], [2, 'BAR'], [70, 0], [10, 0], [20, 0],
  [0, 'LINE'], [8, '0'], [62, 0], [10, 0], [20, 0], [11, 10], [21, 0],
  [0, 'ENDBLK'], [0, 'ENDSEC'],
  [0, 'SECTION'], [2, 'ENTITIES'],
  [0, 'LINE'], [8, 'CUT'], [10, 0], [20, 0], [11, 100], [21, 0],
  [0, 'LWPOLYLINE'], [8, 'CUT'], [62, 5], [90, 2], [70, 1], [10, 10], [20, 10], [42, 1], [10, 30], [20, 10],
  [0, 'CIRCLE'], [8, 'CUT'], [10, 50], [20, 30], [40, 10],
  [0, 'ARC'], [8, 'CUT'], [10, 80], [20, 30], [40, 5], [50, 0], [51, 90],
  [0, 'INSERT'], [8, 'CUT'], [62, 3], [2, 'BAR'], [10, 0], [20, 40], [41, 2], [42, 2],
  [0, 'TEXT'], [8, 'CUT'], [10, 5], [20, 45], [40, 3], [1, 'Hi %%d'],
  [0, 'HATCH'], [8, 'CUT'],
  [0, 'DIMENSION'], [8, 'CUT'],
  [0, 'ENDSEC'], [0, 'EOF'],
]);

test('DXF: units, lines, closed bulge polyline, circle, arc, scaled block, BYLAYER / BYBLOCK colours, text', async () => {
  const r = await readVector(Buffer.from(DXF), 'dxf');
  assert.strictEqual(r.format, 'dxf');
  assert.strictEqual(r.unitsKnown, true);
  near(r.width, 100);
  near(r.height, 45); // y from 0 (the line) to 45 (the text), flipped
  const [line, poly, circle, arc, bar] = r.items;
  assert.strictEqual(r.items.length, 5);

  assert.strictEqual(line.stroke, '#ff0000'); // BYLAYER → layer CUT's red
  assert.strictEqual(line.layer, 'CUT');
  assert.deepStrictEqual(line.d, [['M', 0, 45], ['L', 100, 45]]);

  // bulge 1 = a half circle from (10,10) to (30,10), counter-clockwise (y up): it dips down to y 0 → 45 y down
  assert.strictEqual(poly.stroke, '#0000ff');
  assert.strictEqual(poly.closed, true);
  boxNear(bbox([poly]), [10, 35, 30, 45]);

  assert.strictEqual(circle.closed, true);
  boxNear(bbox([circle]), [40, 5, 60, 25]);

  assert.strictEqual(arc.closed, false);
  near(arc.d[0][1], 85);
  near(arc.d[0][2], 15);
  const end = arc.d[arc.d.length - 1];
  near(end[5], 80);
  near(end[6], 10);

  // the block's line (0,0)-(10,0), scaled 2 at (0,40); its colour BYBLOCK → the INSERT's green
  assert.strictEqual(bar.stroke, '#00ff00');
  boxNear(bbox([bar]), [0, 5, 20, 5]);

  assert.strictEqual(r.texts.length, 1);
  assert.strictEqual(r.texts[0].text, 'Hi °');
  near(r.texts[0].x, 5);
  near(r.texts[0].y, 0);
  near(r.texts[0].size, 3);
  assert.strictEqual(r.texts[0].fill, '#ff0000');

  assert.ok(r.warnings.some((w) => w.code === 'unsupportedEntity' && w.type === 'HATCH' && w.count === 1));
  assert.ok(r.warnings.some((w) => w.code === 'unsupportedEntity' && w.type === 'DIMENSION'));
});

test('DXF: inches, no units, ellipse, spline as exact Béziers, MTEXT codes', async () => {
  const inch = dxf([[0, 'SECTION'], [2, 'HEADER'], [9, '$INSUNITS'], [70, 1], [0, 'ENDSEC'],
    [0, 'SECTION'], [2, 'ENTITIES'], [0, 'LINE'], [8, '0'], [62, 7], [10, 0], [20, 0], [11, 1], [21, 1], [0, 'ENDSEC'], [0, 'EOF']]);
  const a = await readVector(Buffer.from(inch), 'dxf');
  near(a.width, 25.4);
  near(a.height, 25.4);
  assert.strictEqual(a.items[0].stroke, '#000000'); // ACI 7: black on white

  const pairs = [[0, 'SECTION'], [2, 'ENTITIES'],
    [0, 'ELLIPSE'], [8, '0'], [10, 100], [20, 0], [11, 20], [21, 0], [40, 0.5], [41, 0], [42, 2 * Math.PI],
    [0, 'SPLINE'], [8, '0'], [70, 8], [71, 3], [72, 8], [73, 4], [74, 0],
    ...[0, 0, 0, 0, 1, 1, 1, 1].map((k) => [40, k]),
    [10, 0], [20, 0], [10, 10], [20, 20], [10, 30], [20, 20], [10, 40], [20, 0],
    [0, 'MTEXT'], [8, '0'], [10, 0], [20, -20], [40, 5], [71, 2], [1, '{\\fArial|b1;Big}\\PSecond \\H2.5x;line'],
    [0, 'ENDSEC'], [0, 'EOF']];
  const b = await readVector(Buffer.from(dxf(pairs)), 'dxf');
  assert.strictEqual(b.unitsKnown, false);
  assert.ok(b.warnings.some((w) => w.code === 'unitsGuessed'));
  const [ell, spl] = b.items;
  assert.strictEqual(ell.closed, true);
  const e = bbox([ell]);
  near(e.width, 40);
  near(e.height, 20);
  // a clamped cubic spline with 4 control points is one Bézier with those same points (y flipped):
  // (0,0) (10,20) (30,20) (40,0), measured from its start
  assert.strictEqual(spl.d.length, 2);
  const [M, C] = spl.d;
  near(C[1] - M[1], 10);
  near(C[3] - M[1], 30);
  near(C[5] - M[1], 40);
  near(M[2] - C[2], 20); // 20 up in y-up = 20 less in y down
  near(M[2] - C[4], 20);
  near(C[6], M[2]);
  assert.strictEqual(b.texts[0].text, 'Big\nSecond line');
  assert.strictEqual(b.texts[0].anchor, 'middle');
  assert.strictEqual(mtextPlain('a\\~b\\\\c \\S1^2;'), 'a b\\c 1/2');
});

test('binary DXF is refused with dxfBinary', async () => {
  await assert.rejects(readVector(Buffer.from('AutoCAD Binary DXF\r\n\x1a\0\x00\x00'), 'dxf'), { code: 'dxfBinary' });
  await assert.rejects(readVector(Buffer.from('hello'), 'dxf'), { code: 'vectorUnreadable' });
});

// ---------- PDF ----------

function pdfkitFile(draw) {
  return new Promise((resolve) => {
    const mm = 72 / 25.4;
    const doc = new PDFDocument({ size: [100 * mm, 50 * mm], margin: 0, compress: true });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    draw(doc, mm);
    doc.end();
  });
}

test('PDF made by pdfkit (Flate streams): page size, red stroked rect, black filled circle', async () => {
  const pdf = await pdfkitFile((doc, mm) => {
    doc.rect(10 * mm, 5 * mm, 20 * mm, 10 * mm).lineWidth(1).stroke('#ff0000');
    doc.circle(50 * mm, 25 * mm, 10 * mm).fill('#000000');
  });
  assert.ok(pdf.includes('/FlateDecode'), 'the streams are compressed');
  const r = await readVector(pdf, 'pdf');
  assert.strictEqual(r.format, 'pdf');
  assert.strictEqual(r.unitsKnown, true);
  near(r.width, 100);
  near(r.height, 50);
  assert.strictEqual(r.items.length, 2);
  const [rect, circle] = r.items;
  assert.strictEqual(rect.stroke, '#ff0000');
  assert.strictEqual(rect.fill, null);
  near(rect.strokeWidth, PT, 0.001);
  assert.strictEqual(rect.closed, true);
  boxNear(bbox([rect]), [10, 5, 30, 15]);
  assert.strictEqual(circle.fill, '#000000');
  assert.strictEqual(circle.stroke, null);
  assert.strictEqual(circle.closed, true);
  boxNear(bbox([circle]), [40, 15, 60, 35]);
  // the same file read as an Illustrator .ai (PDF content)
  const ai = await readVector(pdf, 'ai');
  assert.strictEqual(ai.format, 'pdf');
  assert.strictEqual(ai.items.length, 2);
});

/** A small PDF written by hand: objects, a classic xref table and the trailer. */
function handPdf(objs, { trailerExtra = '', badXref = false } = {}) {
  let out = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';
  const offs = [];
  objs.forEach((body, i) => {
    offs.push(out.length);
    out += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offs.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`;
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R ${trailerExtra}>>\nstartxref\n${badXref ? 5 : xref}\n%%EOF\n`;
  return Buffer.from(out, 'latin1');
}
const stream = (dict, data) => `<< ${dict} /Length ${Buffer.byteLength(data, 'latin1')} >>\nstream\n${data}\nendstream`;
const CONTENT = [
  'q 0 0 1 RG 2 w 72 72 m 144 72 l S Q',
  '0 1 1 0 k 0 0 72 36 re f',
  '/OC /L1 BDC 0 g 200 100 m 250 100 l 250 130 l h f EMC',
  'q 2 0 0 2 0 0 cm /Fm1 Do Q',
  '/Im1 Do',
  'q 0 0 288 144 re W n Q',
  'BT /F1 12 Tf 10 20 Td (Hi there) Tj ET',
].join('\n');
const HAND_OBJS = [
  '<< /Type /Catalog /Pages 2 0 R >>',
  '<< /Type /Pages /Kids [3 0 R] /Count 1 /MediaBox [0 0 288 144] >>',
  '<< /Type /Page /Parent 2 0 R /Resources << /XObject << /Fm1 5 0 R /Im1 6 0 R >> /Font << /F1 7 0 R >> /Properties << /L1 8 0 R >> >> /Contents 4 0 R >>',
  stream('', CONTENT),
  stream('/Type /XObject /Subtype /Form /BBox [0 0 50 50] /Matrix [1 0 0 1 100 0]', '1 0 0 RG 0 0 m 10 0 l S'),
  stream('/Type /XObject /Subtype /Image /Width 1 /Height 1 /ColorSpace /DeviceGray /BitsPerComponent 8', '\xff'),
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  '<< /Type /OCG /Name (Engrave) >>',
];

function checkHand(r) {
  near(r.width, 101.6);
  near(r.height, 50.8);
  assert.strictEqual(r.items.length, 4);
  const [line, rect, tri, form] = r.items;
  assert.strictEqual(line.stroke, '#0000ff');
  near(line.strokeWidth, 2 * PT, 0.001);
  boxNear(bbox([line]), [25.4, 25.4, 50.8, 25.4]);
  assert.strictEqual(rect.fill, '#ff0000'); // CMYK 0 1 1 0
  boxNear(bbox([rect]), [0, 38.1, 25.4, 50.8]);
  assert.strictEqual(tri.fill, '#000000');
  assert.strictEqual(tri.layer, 'Engrave'); // optional content name
  assert.strictEqual(tri.closed, true);
  assert.strictEqual(form.stroke, '#ff0000');
  boxNear(bbox([form]), [200 * PT, 50.8, 220 * PT, 50.8]); // the form's Matrix, then the 2× cm
  assert.ok(r.warnings.some((w) => w.code === 'images' && w.count === 1));
  assert.ok(r.warnings.some((w) => w.code === 'clipIgnored'));
  assert.strictEqual(r.texts.length, 1);
  const t = r.texts[0];
  assert.strictEqual(t.text, 'Hi there');
  assert.strictEqual(t.font, 'Helvetica');
  near(t.x, 10 * PT);
  near(t.y, 124 * PT);
  near(t.size, 12 * PT);
}

test('hand-written PDF: xref table, inherited MediaBox, CMYK, form XObject, image counted, layer, text', async () => {
  checkHand(await readVector(handPdf(HAND_OBJS), 'pdf'));
});

test('PDF with a broken xref is read by scanning the file', async () => {
  checkHand(await readVector(handPdf(HAND_OBJS, { badXref: true }), 'pdf'));
});

test('PDF streams through ASCII85 + Flate and LZW', async () => {
  // ASCII85 of the Flate-packed content (the encoder is written here, the reader decodes it)
  const a85 = (buf) => {
    let s = '';
    for (let i = 0; i < buf.length; i += 4) {
      const chunk = Buffer.alloc(4);
      buf.copy(chunk, 0, i, i + 4);
      const n = Math.min(4, buf.length - i);
      let v = chunk.readUInt32BE(0);
      if (v === 0 && n === 4) {
        s += 'z';
        continue;
      }
      const c = [];
      for (let k = 0; k < 5; k++) {
        c.unshift(String.fromCharCode((v % 85) + 33));
        v = Math.floor(v / 85);
      }
      s += c.join('').slice(0, n + 1);
    }
    return `${s}~>`;
  };
  const packed = a85(zlib.deflateSync(Buffer.from('1 0 0 rg 0 0 72 72 re f')));
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 144 144] /Contents 4 0 R >>',
    stream('/Filter [/ASCII85Decode /FlateDecode]', packed),
  ];
  const r = await readVector(handPdf(objs), 'pdf');
  assert.strictEqual(r.items.length, 1);
  assert.strictEqual(r.items[0].fill, '#ff0000');
  boxNear(bbox(r.items), [0, 25.4, 25.4, 50.8]);
  assert.strictEqual(ascii85(Buffer.from('87cURD]i,"Ebo80~>')).toString(), 'Hello World!');
  // the PDF reference's own LZW example
  assert.strictEqual(lzw(Buffer.from([0x80, 0x0b, 0x60, 0x50, 0x22, 0x0c, 0x0c, 0x85, 0x01]), 1, { addDecoded() {} }).toString(), '-----A---B');
});

test('encrypted PDF is refused with pdfEncrypted', async () => {
  const pdf = handPdf(HAND_OBJS, { trailerExtra: '/Encrypt << /Filter /Standard /V 1 >> ' });
  await assert.rejects(readVector(pdf, 'pdf'), { code: 'pdfEncrypted' });
});

// ---------- EPS (Ghostscript) ----------

test('EPS through Ghostscript: a red box and a blue disc', async (t) => {
  const eps = `%!PS-Adobe-3.0 EPSF-3.0
%%BoundingBox: 0 0 144 72
%%EndComments
1 0 0 setrgbcolor 2 setlinewidth
10 10 moveto 134 10 lineto 134 62 lineto 10 62 lineto closepath stroke
0 0 1 setrgbcolor 72 36 20 0 360 arc fill
showpage
%%EOF
`;
  let r;
  try {
    r = await readVector(Buffer.from(eps), 'eps', { timeoutMs: 60000 });
  } catch (e) {
    if (e.code === 'epsUnreadable' || e.code === 'vectorTimeout') return t.skip(`Ghostscript (WebAssembly) not available here: ${e.message}`);
    throw e;
  }
  assert.strictEqual(r.format, 'pdf');
  near(r.width, 144 * PT);
  near(r.height, 72 * PT);
  const box = r.items.find((i) => i.stroke === '#ff0000');
  const disc = r.items.find((i) => i.fill === '#0000ff');
  assert.ok(box && disc, 'both shapes read');
  boxNear(bbox([box]), [10 * PT, 10 * PT, 134 * PT, 62 * PT], 0.05);
  near(box.strokeWidth, 2 * PT, 0.01);
  boxNear(bbox([disc]), [52 * PT, 16 * PT, 92 * PT, 56 * PT], 0.05);
});

// ---------- limits and helpers ----------

test('limits: size, segments, unknown kinds', async () => {
  await assert.rejects(readVector(Buffer.alloc(100), 'svg', { maxBytes: 10 }), { code: 'vectorTooBig' });
  await assert.rejects(readVector(Buffer.from('x'), 'cdr'), { code: 'vectorUnsupported' });
  await assert.rejects(readVector(Buffer.from('<html></html>'), 'svg'), { code: 'vectorUnreadable' });
  await assert.rejects(readVector(Buffer.from('not a pdf'), 'pdf'), { code: 'vectorUnreadable' });
  let d = 'M0 0';
  for (let i = 1; i < 50; i++) d += ` L${i} ${i % 2}`;
  const svg = `<svg width="10mm" height="10mm"><path d="${d}" stroke="red"/><path d="${d}" stroke="blue"/></svg>`;
  const r = await readVector(Buffer.from(svg), 'svg', { maxSegments: 60 });
  assert.strictEqual(r.items.length, 1);
  assert.ok(r.warnings.some((w) => w.code === 'tooManySegments'));
});

test('bbox and toSvgPath', () => {
  const items = [{ d: [['M', 0, 0], ['C', 0, 10, 10, 10, 10, 0], ['Z']] }, { d: [['M', -5, 2], ['L', 1, 3]] }];
  const b = bbox(items);
  near(b.minX, -5);
  near(b.maxX, 10);
  near(b.maxY, 7.5); // the curve's top, not its control points
  assert.strictEqual(bbox([]), null);
  assert.strictEqual(toSvgPath([['M', 1.23456, -0.0001], ['L', 2, 3], ['C', 1, 2, 3, 4, 5, 6.5], ['Z']]), 'M1.235 0L2 3C1 2 3 4 5 6.5Z');
});
