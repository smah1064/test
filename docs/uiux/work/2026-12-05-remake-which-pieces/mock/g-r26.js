// r26: the printer's or workshop's WhatsApp for a remake of ticked names / ticked photos (ux-spec §11.3 R3, words §11.5 and §5).
// The text is the REAL message of today's code (src/dispatch.js whatsappText in /home/user/test, my order POD-1003 in g-data-r2),
// with the spec's lines put in: T.redo after the greeting; the «اللون / المقاس» line replaced by T.redoNames / T.redoPhotos;
// the quantity cut to the remade copies; T.redoWhy and T.redoFree; the file label file.redoNames / file.redoPhotos.
// Drawn as r14 is (designer F's look: WhatsApp's colours, the dashed marks round new or changed lines, a legend under it).
// Also writes the plain texts to stdout (copied into notes-G.md R2). Run: node g-r26.js
const fs = require('fs'); const path = require('path');
const { chromium } = require('playwright'); const sharp = require('/home/user/test/node_modules/sharp');
const D = require('/home/user/test/src/dispatch.js');
const IMG = path.join(__dirname, '..', 'img'); const FD = '/home/user/test/public/fonts/files/';
const FONTS = [['arabic', 400], ['arabic', 700], ['latin', 400], ['latin', 700]].map(([s, w]) => `@font-face{font-family:"Cairo";font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(FD + `cairo-${s}-${w}-normal.woff2`).toString('base64')}) format("woff2");}`).join('');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const db = JSON.parse(fs.readFileSync('/tmp/claude-0/s/648517087483/scratchpad/remake/g-data-r2/db.json', 'utf8'));
const order = db.orders[0];
const W = {
  ar: { redo: '🔁 إعادة لشغلانة اتعملت قبل كده، مش طلب جديد. القطع دي بس:', why: 'المشكلة', free: 'على حسابكم زي ما اتفقنا: من غير حساب جديد.', time: '٥:٤٥ م',
    names: { line: '📋 الأسماء اللي تتعاد بس (٢ من ٦٠): منى سامي، يوسف عادل.', qty: '٢', reason: 'الطباعة مش زي التصميم', file: 'الأسماء اللي تتعاد (PDF، صفحة لكل نسخة)' },
    photos: { line: '📷 الصور اللي تتعاد بس: ٧ (١٠ × ١٥ سم ×١)، ١٢ (١٣ × ١٨ سم ×١).', qty: '٢', reason: 'وصلت مكسورة أو فيها عيب', file: 'الصور اللي تتعاد (ZIP، فولدر لكل مقاس)' },
    leg: { names: ['العلامات بتوضّح السطور الجديدة والمتغيّرة بس، مش جزء من الرسالة.', 'مثال: إعادة اسمين (رقم ٣ و١٨) من ٦٠ كارت دعوة، والمطبعة / الورشة هي اللي بتتحمل. الملف فيه الاسمين دول بس.'],
      photos: ['العلامات بتوضّح السطور الجديدة والمتغيّرة بس، مش جزء من الرسالة.', 'مثال: إعادة صورتين (٧، ونسخة واحدة من ١٢) من ٣٦ صورة، والمطبعة / الورشة هي اللي بتتحمل. الـZIP فيه الصورتين دول بس.'] } },
  en: { redo: '🔁 Remake of a job made before, not a new order. Only these pieces:', why: 'What was wrong', free: 'At your cost, as agreed: no new charge.', time: '5:45 pm',
    names: { line: '📋 Only these names are remade (2 of 60): منى سامي, يوسف عادل', qty: '2', reason: "The print doesn't match the design", file: 'Names to remake (PDF, one page per copy)' },
    photos: { line: '📷 Only these photos are remade: 7 (10 × 15 cm ×1), 12 (13 × 18 cm ×1)', qty: '2', reason: 'Arrived broken or damaged', file: 'Photos to remake (ZIP, a folder per size)' },
    leg: { names: ['The marks show the new and changed lines only; they are not part of the message.', 'Sample: a remake of 2 names (#3 and #18) of 60 invitations, at the printer / workshop’s cost. The file holds those two names only.'],
      photos: ['The marks show the new and changed lines only; they are not part of the message.', 'Sample: a remake of 2 photos (7, and one copy of 12) of 36, at the printer / workshop’s cost. The ZIP holds those two photos only.'] } },
};
const real = (lang, i) => { const item = Object.assign({}, order.items[i], { position: i + 1 }); const design = db.designs[item.designId];
  return D.whatsappText({ house: { name: 'Cairo Print House' }, order, item, design, lang, note: '', due: null, stage: null, expires: '2026-12-12T00:00:00Z', files: [{ label: '@@FILE@@', url: 'https://x' }] }); };
function build(lang, kind) {
  const w = W[lang]; const k = w[kind];
  const out = [];
  for (const l of real(lang, kind === 'names' ? 0 : 1).replace(/https?:\/\/\S+/g, 'https://…').split('\n')) {
    if (/^\*(اللون \/ المقاس|Colour \/ size):\*/.test(l)) out.push('[[' + k.line + ']]');
    else if (/^\*(الكمية|Quantity):\*/.test(l)) { out.push('[[' + l.replace(/:\*.*$/, ':* ') + k.qty + ']]'); out.push('', `[[*${w.why}:* ${k.reason}]]`, `[[*${w.free}*]]`); }
    else if (l.includes('@@FILE@@')) out.push('[[' + l.replace('@@FILE@@', k.file) + ']]');
    else out.push(l);
  }
  const i = out.findIndex((l) => /^(من فضلك|Please)/.test(l)); out.splice(i + 2, 0, '[[*' + w.redo + '*]]', '');
  return out;
}
(async () => {
  const b = await chromium.launch();
  for (const kind of ['names', 'photos']) for (const lang of ['ar', 'en']) {
    const lines = build(lang, kind); const w = W[lang];
    console.log(`----- r26 ${kind} ${lang}\n` + lines.map((l) => l.replace(/^\[\[|\]\]$/g, '')).join('\n'));
    const fmt = (l) => { let ring = false; if (l.startsWith('[[')) { ring = true; l = l.slice(2, -2); } const h = esc(l).replace(/\*([^*]+)\*/g, '<b>$1</b>').replace(/(https:\/\/…)/g, '<span class="lk" dir="ltr">$1</span>'); return `<div class="ln${ring ? ' mark' : ''}">${h || '&nbsp;'}</div>`; };
    const html = `<!doctype html><html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><style>${FONTS}</style>
<style>body{margin:0;background:#efeae2;font-family:"Cairo",sans-serif;color:#111b21}
.top{background:#f0f2f5;border-bottom:1px solid #d1d7db;padding:12px 16px;font-weight:700;font-size:15px}
.chat{padding:14px 10px 18px}.bub{background:#fff;border-radius:10px;border-start-start-radius:2px;padding:8px 10px 6px;margin-inline-end:20px;font-size:14px;line-height:1.55;box-shadow:0 1px .5px rgba(11,20,26,.13)}
.ln{white-space:pre-wrap;overflow-wrap:anywhere}.mark{margin-block:9px}.lk{color:#027eb5}.leg{margin:6px 14px 18px;padding:10px 12px;border:1px solid #9aa4b0;border-radius:12px;background:#fff;font-size:13px;line-height:1.5}.leg p{margin:0}.leg p+p{margin-top:4px;color:#3a4350}.t{font-size:11px;color:#667781;text-align:end;margin-top:2px}</style></head>
<body><div class="top">${lang === 'ar' ? 'إبداع' : 'ebda3'}</div><div class="chat"><div class="bub">${lines.map(fmt).join('')}<div class="t">${w.time}</div></div></div><div class="leg"><p>${w.leg[kind][0]}</p><p>${w.leg[kind][1]}</p></div></body></html>`;
    const ctx = await b.newContext({ viewport: { width: 360, height: 800 }, deviceScaleFactor: 2 }); const page = await ctx.newPage(); const errs = []; page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    await page.setContent(html, { waitUntil: 'networkidle' }); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(600);
    let H = await page.evaluate(() => Math.ceil(document.body.getBoundingClientRect().height)); await page.setViewportSize({ width: 360, height: H }); await page.waitForTimeout(300); H = await page.evaluate(() => Math.ceil(document.body.getBoundingClientRect().height)); await page.setViewportSize({ width: 360, height: H }); await page.waitForTimeout(300);
    const sw = await page.evaluate(() => document.documentElement.scrollWidth);
    const marks = await page.evaluate(() => [...document.querySelectorAll('.mark')].map((e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }));
    const png = await page.screenshot({ clip: { x: 0, y: 0, width: 360, height: H } });
    const svg = `<svg width="720" height="${H * 2}" xmlns="http://www.w3.org/2000/svg">${marks.map((r) => `<rect x="${(r.x - 4) * 2}" y="${(r.y - 2) * 2}" width="${(r.w + 8) * 2}" height="${(r.h + 4) * 2}" rx="12" fill="none" stroke="#111" stroke-width="4" stroke-dasharray="14 9"/>`).join('')}</svg>`;
    const name = `r26-${kind}-${lang}-360.png`;
    fs.writeFileSync(path.join(IMG, name), await sharp(png).composite([{ input: Buffer.from(svg) }]).png().toBuffer());
    console.log(name, 'H', H, 'scrollWidth', sw, errs); await ctx.close();
  }
  await b.close();
})();
