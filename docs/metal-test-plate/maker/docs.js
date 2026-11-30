'use strict';
// The test plate's papers: a 1:1 drawing with the part numbers, the guide with what to send back (Arabic, then
// English), and a preview picture for WhatsApp. Reads plate.json (build.js); writes to ./out.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const serve = require('./serve');

const OUT = path.join(__dirname, 'out');
const { PW, PH, outside, inside, labels, cutM, pierces } = JSON.parse(fs.readFileSync(path.join(__dirname, 'plate.json'), 'utf8'));
const d = (loop) => `M${loop.map(([x, y]) => `${x} ${y}`).join('L')}Z`;
const all = [...outside, ...inside].map(d).join('');
const arNum = (s) => String(s);

/** The plate as SVG in mm. look: 'drawing' (grey steel, red cut lines) or 'steel' (black powder coat, for the preview). */
function plateSvg(look, { widthCss = `${PW}mm`, heightCss = `${PH}mm` } = {}) {
  const steel = look === 'steel' ? '#26282c' : '#d4d4d4';
  const lab = labels.map((l) => {
    const color = look === 'steel' ? (l.bold ? '#ffb04d' : (l.color === '#ffffff' ? '#ffffff' : '#ff8fb1')) : (l.bold ? '#c2410c' : (l.color === '#ffffff' ? '#111111' : '#9d174d'));
    return `<text x="${l.x}" y="${l.y}" font-size="${l.size || 3.2}" font-family="Cairo, Arial, sans-serif" font-weight="700" fill="${color}" text-anchor="${l.anchor || 'middle'}">${arNum(l.t)}</text>`;
  }).join('');
  const lines = look === 'drawing' ? `<path d="${all}" fill="none" stroke="#e00000" stroke-width="0.12"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PW} ${PH}" width="${widthCss}" height="${heightCss}"><path d="${all}" fill="${steel}" fill-rule="evenodd"/>${lines}${lab}</svg>`;
}

const PARTS_AR = [
  ['1.1 – 1.7', 'قضبان واقفة طولها 20 مم وعرضها: 0.8 / 1 / 1.25 / 1.5 / 2 / 2.5 / 3 مم.'],
  ['2.1 – 2.7', 'شقوق طولها 20 مم وعرضها: 0.8 / 1 / 1.25 / 1.5 / 2 / 2.5 / 3 مم.'],
  ['3.1 – 3.7', 'فتحات دايرية قطرها: 0.8 / 1 / 1.25 / 1.5 / 2 / 2.5 / 3 مم.'],
  ['4 – 6', 'نقط 2 و3 و4 مم ماسكاها وصلة طولها 3 مم، عرضها 1.5 مم (صف 4) و2 مم (صف 5) و2.5 مم (صف 6).'],
  ['7', '«عائلة الشريف» بإعداداتنا الآمنة دلوقتي: الحروف متخنة شوية والوصلات 2.5 مم.'],
  ['8', 'نفس الاسم بإعدادات دقيقة: الحروف بتخانتها الأصلية والوصلات 1 مم.'],
  ['9', '«عَائِلَةُ الشَّرِيفِ» بالتشكيل، بخط أميري، حروفها أصغر شوية من آية الكرسي على لوحة 60 × 80، بالإعدادات الآمنة.'],
  ['10', 'نفس الكلام بالتشكيل بإعدادات دقيقة (وصلات 1 مم).'],
  ['11', 'كلام صغير متزاحم (حروف 8.5 مم ووصلات 1 مم)، زي الكتابة الصغيرة حوالين اللوحات الكبيرة. ده أصعب جزء.'],
  ['12.1 – 12.6', 'قضبان طويلة 106 مم زي الألف واللام، عرضها: 0.8 / 1 / 1.25 / 1.5 / 2 / 3 مم. هل تفضل مستقيمة ولا تتعوج من الحرارة؟'],
  ['13.1 – 13.3', 'فتحات تعليق قطرها 4 / 5 / 6 مم في شريط عرضه 16 مم، زي إطار اللوحة.'],
  ['14.1 – 14.3', 'أطراف حديد مدببة بزاوية 30° / 45° / 60°: تفضل حادة ولا تتحرق؟'],
  ['14.4 – 14.6', 'زوايا داخلية حادة (شق على شكل V) بزاوية 60° / 45° / 30°.'],
  ['15.1 – 15.3', 'نقط 2 / 3 / 4 مم ماسكاها وصلة 1 مم.'],
  ['15.4 – 15.6', 'نفس النقط ماسكاها وصلة 0.8 مم.'],
];
const PARTS_EN = [
  ['1.1 – 1.7', 'Standing bars, 20 mm long, 0.8 / 1 / 1.25 / 1.5 / 2 / 2.5 / 3 mm wide.'],
  ['2.1 – 2.7', 'Slots, 20 mm long, 0.8 / 1 / 1.25 / 1.5 / 2 / 2.5 / 3 mm wide.'],
  ['3.1 – 3.7', 'Round holes, 0.8 / 1 / 1.25 / 1.5 / 2 / 2.5 / 3 mm diameter.'],
  ['4 – 6', 'Dots of 2, 3 and 4 mm held by a 3 mm long link, 1.5 mm (row 4), 2 mm (row 5) and 2.5 mm (row 6) wide.'],
  ['7', 'A family name at our current safe settings: letters thickened slightly, 2.5 mm links.'],
  ['8', 'The same name at fine settings: letters as drawn, 1 mm links.'],
  ['9', 'Words with all their small vowel marks (Amiri), letters slightly smaller than Ayat al-Kursi on a 60 x 80 cm piece; safe settings.'],
  ['10', 'The same words at fine settings (1 mm links).'],
  ['11', 'Small, crowded text (8.5 mm letters, 1 mm links), like the small writing round big pieces. The hardest part.'],
  ['12.1 – 12.6', 'Long bars, 106 mm, like the letters alif and lam: 0.8 / 1 / 1.25 / 1.5 / 2 / 3 mm wide. Do they stay straight or warp from the heat?'],
  ['13.1 – 13.3', 'Hanging holes of 4 / 5 / 6 mm in a 16 mm band, as on the frame.'],
  ['14.1 – 14.3', 'Sharp steel tips of 30 / 45 / 60 degrees: do they stay sharp or burn?'],
  ['14.4 – 14.6', 'Sharp inside corners (V notches) of 60 / 45 / 30 degrees.'],
  ['15.1 – 15.3', 'Dots of 2 / 3 / 4 mm held by a 1 mm link.'],
  ['15.4 – 15.6', 'The same dots held by a 0.8 mm link.'],
];
const ASK_AR = [
  'صورة واضحة للوح بعد القص، وصورة بعد الدهان (من قريب على الأجزاء من 7 لـ 11).',
  'لكل صف من 1 لـ 3 ومن 12 لـ 15: أصغر رقم طلع سليم (مثلاً: «1.2 سليم، 1.1 اتحرق»).',
  'الأجزاء من 7 لـ 11: إيه اللي طلع نضيف، وإيه اللي اتحرق أو اتقفل أو وقع.',
  'فتحة التعليق المناسبة للمسمار والفاصل اللي بتستخدموه (13.1 أو 13.2 أو 13.3).',
  'نوع الماكينة وقدرتها (فايبر ليزر؟)، وسرعة وقدرة القص، وعرض القص (kerf).',
  'تقدروا تقصّوا ستانلس 1.2 أو 1.5 مم (لامع أو مطفي)؟ وبكام؟',
  'سعر ومدة اللوح ده (قص ودهان)، وتقدير سعر لوحة 60 × 80 سم و75 × 100 سم.',
];
const ASK_EN = [
  'A clear photo of the plate after cutting, and one after powder coating (close-ups of parts 7 to 11).',
  'For rows 1 to 3 and 12 to 15: the smallest number that came out sound (for example "1.2 fine, 1.1 burnt").',
  'Parts 7 to 11: what came out clean, and what burnt, closed up or fell out.',
  'Which hanging hole fits your screw and spacer (13.1, 13.2 or 13.3).',
  'The machine and its power (fibre laser?), the cutting speed and power used, and the kerf.',
  'Can you cut 1.2 or 1.5 mm stainless steel (mirror or brushed)? At what price?',
  'Price and time for this plate (cut and coat), and an estimate for a 60 x 80 cm and a 75 x 100 cm piece.',
];
const HOW_AR = [
  `المقاس ${PW} × ${PH} مم، قطعة واحدة، من صاج حديد مدرفل على البارد 1.5 مم (DC01). الركن الشمال اللي فوق مقطوع مائل عشان نعرف الاتجاه.`,
  `ملف القص: ebda3-test-plate-v2.dxf بالملي. الطبقات: OUTSIDE الحافة الخارجية، INSIDE القطع الداخلية (${pierces - 1} قطعة). طول القص حوالي ${cutM.toFixed(1)} متر.`,
  'اقصّوا الداخلي الأول وبعدين الحافة. الملف من غير تعويض عرض القص: ظبطوه في برنامج الماكينة.',
  'الدهان: إلكتروستاتيك أسود مطفي. ولو ينفع، حتة صغيرة من البواقي دهبي وحتة برونز.',
];
const HOW_EN = [
  `${PW} x ${PH} mm, one piece, 1.5 mm cold-rolled mild steel (DC01). The top-left corner is cut off at an angle to show the orientation.`,
  `Cutting file: ebda3-test-plate-v2.dxf, in mm. Layers: OUTSIDE = the outer edge, INSIDE = the inner cut-outs (${pierces - 1}). Cut length about ${cutM.toFixed(1)} m.`,
  'Cut the inside first, then the edge. No kerf compensation in the file: set it on the machine.',
  'Coating: matte black powder coat. If possible, a small offcut in gold and one in bronze.',
];

const css = `
  @page { margin: 0 }
  * { box-sizing: border-box }
  body { margin: 0; font-family: Cairo, Arial, sans-serif; color: #1d1d1f }
  h1 { margin: 0 0 2mm; font-size: 7mm } h2 { margin: 5mm 0 2mm; font-size: 4.6mm }
  .ar { direction: rtl; text-align: right } .en { direction: ltr; text-align: left }
  table { width: 100%; border-collapse: collapse; font-size: 3.15mm; line-height: 1.4 }
  td { border-bottom: 0.2mm solid #e3e3e3; padding: 0.8mm 1.5mm; vertical-align: top }
  td.n { white-space: nowrap; font-weight: 700; color: #9d174d; width: 24mm; direction: ltr; text-align: center }
  ol { margin: 0; padding-inline-start: 6mm; font-size: 3.4mm; line-height: 1.55 }
  ul { margin: 0; padding-inline-start: 6mm; font-size: 3.25mm; line-height: 1.5 }
  .muted { color: #555 } .box { border: 0.3mm solid #f08c00; background: #fff8ec; border-radius: 2mm; padding: 2.5mm 4mm; margin: 3mm 0 }
`;
const fonts = '<link rel="stylesheet" href="/fonts/fonts.css">';

function drawingHtml() {
  const W = PW + 20; const H = PH + 34;
  return `<!doctype html><html><head><meta charset="utf-8">${fonts}<style>${css} @page { size: ${W}mm ${H}mm }
    .page { width: ${W}mm; height: ${H}mm; padding: 6mm 10mm; position: relative }
    .top { display: flex; justify-content: space-between; align-items: baseline; height: 18mm }
  </style></head><body><div class="page">
    <div class="top"><div class="en"><b style="font-size:5.2mm">ebda3.me — Metal test plate v2 · 1:1</b><br><span class="muted" style="font-size:3.2mm">${PW} x ${PH} mm · 1.5 mm steel · print at 100% · red = cut · numbers are not cut</span></div>
    <div class="ar"><b style="font-size:5.6mm">إبداع — لوح تجربة قص المعدن (نسخة 2) · مقاس حقيقي</b><br><span class="muted" style="font-size:3.4mm">اطبعوا 100% من غير تصغير · الأحمر = خط القص · الأرقام للشرح بس ومش بتتقص</span></div></div>
    ${plateSvg('drawing')}
  </div></body></html>`;
}

function guideHtml() {
  const rows = (list) => list.map(([n, t]) => `<tr><td class="n"><bdi dir="ltr">${n}</bdi></td><td>${t}</td></tr>`).join('');
  return `<!doctype html><html><head><meta charset="utf-8">${fonts}<style>${css} @page { size: A4 }
    .page { width: 210mm; min-height: 297mm; padding: 11mm 12mm; page-break-after: always }
    .pic { text-align: center; margin: 2mm 0 1mm }
  </style></head><body>
  <div class="page ar">
    <h1>لوح تجربة قص المعدن — إبداع (ebda3.me)</h1>
    <p class="muted" style="margin:0;font-size:3.5mm">الغرض: نعرف أدق شغل تقدر الورشة تعمله ويفضل سليم بعد الدهان: أرفع خط، أضيق شق، أصغر فتحة، أرفع وصلة، وأصغر كتابة. على أساسه هنحدد شكل وحدود الشغل اللي هنطلبه.</p>
    <div class="pic">${plateSvg('drawing', { widthCss: '92mm', heightCss: `${(92 * PH) / PW}mm` })}</div>
    <h2>إزاي يتعمل</h2><ul>${HOW_AR.map((x) => `<li>${x}</li>`).join('')}</ul>
    <h2>الأجزاء بالأرقام</h2><table>${rows(PARTS_AR)}</table>
  </div>
  <div class="page ar">
    <h2 style="margin-top:0">ابعتولنا</h2><ol>${ASK_AR.map((x) => `<li>${x}</li>`).join('')}</ol>
    <div class="box">الأجزاء 7 و9 هي طريقتنا الآمنة دلوقتي، و8 و10 و11 و15 هي الشغل الأدق (وصلات 1 مم وأقل). لو الأدق طلع نضيف، هنقدر نعمل شغل أدق وأكتر.</div>
    <h2>جدول النتيجة (اكتبوا: سليم / اتحرق / وقع / اتقفل بالدهان)</h2>
    <table>${['1 قضبان', '2 شقوق', '3 فتحات', '4 – 6 نقط ووصلات', '7', '8', '9', '10', '11', '12 قضبان طويلة', '13 فتحات تعليق', '14 أطراف وزوايا', '15 نقط بوصلات 1 و0.8 مم'].map((x) => `<tr><td class="n" style="width:40mm;text-align:right;direction:rtl">${x}</td><td style="height:9mm"></td></tr>`).join('')}</table>
  </div>
  <div class="page en">
    <h1>Metal test plate — ebda3.me</h1>
    <p class="muted" style="margin:0;font-size:3.5mm">Purpose: to learn the finest work the workshop can cut that stays sound after powder coating: the thinnest line, narrowest slot, smallest hole, thinnest link and smallest lettering.</p>
    <h2>How to make it</h2><ul>${HOW_EN.map((x) => `<li>${x}</li>`).join('')}</ul>
    <h2>The parts</h2><table>${rows(PARTS_EN)}</table>
    <h2>Please send back</h2><ol>${ASK_EN.map((x) => `<li>${x}</li>`).join('')}</ol>
  </div>
  </body></html>`;
}

function previewHtml() {
  return `<!doctype html><html><head><meta charset="utf-8">${fonts}<style>${css}
    body { background: #ece9e4 } .wrap { width: 1400px; padding: 26px 30px }
    h1 { font-size: 30px } .sub { font-size: 17px; color: #555; margin: 4px 0 16px }
  </style></head><body><div class="wrap ar">
    <h1>لوح تجربة قص المعدن (نسخة 2)</h1>
    <p class="sub">${PW} × ${PH} مم، صاج 1.5 مم، قطعة واحدة. البرتقالي: الكتابة (7 و9 آمن، 8 و10 و11 دقيق 1 مم). الوردي: أرقام الأجزاء.</p>
    ${plateSvg('steel', { widthCss: '1340px', heightCss: `${(1340 * PH) / PW}px` })}
  </div></body></html>`;
}

(async () => {
  const s = await serve();
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const tmp = (name, html) => { const f = path.join(__dirname, name); fs.writeFileSync(f, html); return `${s.base}/tp/${name}`; };
  await page.goto(tmp('drawing.html', drawingHtml()), { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.pdf({ path: path.join(__dirname, 'p-drawing.pdf'), preferCSSPageSize: true, printBackground: true });
  await page.goto(tmp('guide.html', guideHtml()), { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.pdf({ path: path.join(__dirname, 'p-guide.pdf'), preferCSSPageSize: true, printBackground: true });
  execFileSync('pdfunite', [path.join(__dirname, 'p-guide.pdf'), path.join(__dirname, 'p-drawing.pdf'), path.join(OUT, 'ebda3-test-plate-v2.pdf')]);
  const pv = await browser.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 2 });
  await pv.goto(tmp('preview.html', previewHtml()), { waitUntil: 'networkidle' });
  await pv.evaluate(() => document.fonts.ready);
  await pv.screenshot({ path: path.join(OUT, 'preview.png'), fullPage: true });
  const readme = ['إبداع — لوح تجربة قص المعدن (نسخة 2)', '', 'إزاي يتعمل:', ...HOW_AR.map((x) => `- ${x}`), '', 'الأجزاء:', ...PARTS_AR.map(([n, t]) => `- ${n}: ${t}`), '', 'ابعتولنا:', ...ASK_AR.map((x, i) => `${i + 1}. ${x}`),
    '', '────────────', '', 'ebda3.me — Metal test plate v2', '', 'How to make it:', ...HOW_EN.map((x) => `- ${x}`), '', 'The parts:', ...PARTS_EN.map(([n, t]) => `- ${n}: ${t}`), '', 'Please send back:', ...ASK_EN.map((x, i) => `${i + 1}. ${x}`), ''].join('\r\n');
  fs.writeFileSync(path.join(OUT, 'README.txt'), '﻿' + readme);
  await browser.close();
  s.close();
  console.log(fs.readdirSync(OUT));
})().catch((e) => { console.error(e); process.exit(1); });
