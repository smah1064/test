// r14: the printer's or workshop's WhatsApp message, drawn as the phone shows it (look of several-orders-send/img/s5-message-*).
// The BEFORE text is the REAL message of the live copy (src/dispatch.js whatsappText at f4ae39f, sample order POD-1001, T-shirt of 23 pieces).
// The AFTER text is that real message with the spec's section-5 `T.redo*` lines added and the colour/size, code and quantity lines cut to the one remade piece.
const fs = require('fs'); const path = require('path');
const { chromium } = require('playwright'); const sharp = require('/home/user/test/node_modules/sharp');
const D = require('/tmp/claude-0/s/648517087483/scratchpad/live/src/dispatch.js');
const IMG = path.join(__dirname, '..', 'img'); const FD = '/home/user/test/public/fonts/files/';
const FONTS = [['arabic', 400], ['arabic', 700], ['latin', 400], ['latin', 700]].map(([s, w]) => `@font-face{font-family:"Cairo";font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(FD + `cairo-${s}-${w}-normal.woff2`).toString('base64')}) format("woff2");}`).join('');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const db = JSON.parse(fs.readFileSync('/tmp/claude-0/s/648517087483/scratchpad/remake/f-data3/db.json', 'utf8'));
const order = db.orders[0]; const item = Object.assign({}, order.items[0], { position: 1 }); const design = db.designs[item.designId];
const real = (lang) => D.whatsappText({ house: { name: 'Cairo Print House' }, order, item, design, lang, note: '', due: null, stage: null, expires: '2026-12-12T00:00:00Z',
  files: [{ label: lang === 'ar' ? 'ملف الطباعة PNG (خلفية شفافة)' : 'Print file PNG (transparent background)', url: 'https://x' }, { label: lang === 'ar' ? 'معاينة العميل PDF' : 'Customer preview PDF', url: 'https://x' }] });
const W = {
  ar: { redo: '🔁 إعادة لشغلانة اتعملت قبل كده، مش طلب جديد. القطع دي بس:', why: (r) => `المشكلة: ${r}`, free: 'على حسابكم زي ما اتفقنا: من غير حساب جديد.', reason: 'وصلت مكسورة أو فيها عيب', line: 'أسود، M ×١', qty: '١', time: '٣:٣٢ م',
    leg: ['العلامات بتوضّح السطور الجديدة والمتغيّرة بس، مش جزء من الرسالة.', 'مثال: إعادة قطعة واحدة (أسود، M) من ٢٣ في الطلب، والمطبعة / الورشة هي اللي بتتحمل.'], legB: ['الرسالة النهارده لو اتعملت إعادة لقطعة واحدة: كل السطور (٢٣ قطعة)، ومفيش كلمة إن ده إعادة.', 'من غير أي علامات: دي الرسالة الحقيقية كما هي.'] },
  en: { redo: '🔁 Remake of a job made before, not a new order. Only these pieces:', why: (r) => `What was wrong: ${r}`, free: 'At your cost, as agreed: no new charge.', reason: 'Arrived broken or damaged', line: 'Black · M ×1', qty: '1', time: '3:32 pm',
    leg: ['The marks show the new and changed lines only; they are not part of the message.', 'Sample: a remake of one piece (black M) of 23 in the order, at the printer / workshop’s cost.'], legB: ['Today’s message for a remake of one piece: every line (23 pieces), and no word that it is a remake.', 'No marks: this is the real message as it is.'] },
};
const skuOf = item.quantities[3].sku;
function build(lang, after) {
  const w = W[lang]; let lines = real(lang).replace(/https?:\/\/\S+/g, 'https://…').split('\n');
  if (!after) return lines;
  const out = []; let seenQty = false;
  for (const l of lines) {
    if (/^\*(الكود|Code):\*/.test(l)) out.push('[[' + l.replace(/:\*.*$/, ':* ') + (lang === 'ar' ? '‎' : '') + skuOf + ']]');
    else if (/^\*(اللون \/ المقاس|Colour \/ size):\*/.test(l)) out.push('[[' + l.replace(/:\*.*$/, ':* ') + w.line + ']]');
    else if (/^\*(الكمية|Quantity):\*/.test(l)) { out.push('[[' + l.replace(/:\*.*$/, ':* ') + w.qty + ']]'); out.push('', '[[*' + (lang === 'ar' ? 'المشكلة' : 'What was wrong') + ':* ' + w.reason + ']]', '[[*' + w.free + '*]]'); }
    else out.push(l);
    if (/^(من فضلك|Please)/.test(l)) { /* intro, then blank, then the remake line */ }
  }
  const i = out.findIndex((l) => /^(من فضلك|Please)/.test(l));
  out.splice(i + 2, 0, '[[*' + w.redo + '*]]', '');
  return out;
}
(async () => {
  const b = await chromium.launch();
  for (const [lang, after] of [['ar', true], ['en', true], ['ar', false]]) {
    const lines = build(lang, after); const w = W[lang];
    const fmt = (l) => { let ring = false; if (l.startsWith('[[')) { ring = true; l = l.slice(2, -2); } const h = esc(l).replace(/\*([^*]+)\*/g, '<b>$1</b>').replace(/(https:\/\/…)/g, '<span class="lk" dir="ltr">$1</span>'); return `<div class="ln${ring ? ' mark' : ''}">${h || '&nbsp;'}</div>`; };
    const html = `<!doctype html><html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><style>${FONTS}</style>
<style>body{margin:0;background:#efeae2;font-family:"Cairo",sans-serif;color:#111b21}
.top{background:#f0f2f5;border-bottom:1px solid #d1d7db;padding:12px 16px;font-weight:700;font-size:15px}
.chat{padding:14px 10px 18px}.bub{background:#fff;border-radius:10px;border-start-start-radius:2px;padding:8px 10px 6px;margin-inline-end:20px;font-size:14px;line-height:1.55;box-shadow:0 1px .5px rgba(11,20,26,.13)}
.ln{white-space:pre-wrap;overflow-wrap:anywhere}.mark{margin-block:9px}.lk{color:#027eb5}.leg{margin:6px 14px 18px;padding:10px 12px;border:1px solid #9aa4b0;border-radius:12px;background:#fff;font-size:13px;line-height:1.5}.leg p{margin:0}.leg p+p{margin-top:4px;color:#3a4350}.t{font-size:11px;color:#667781;text-align:end;margin-top:2px}</style></head>
<body><div class="top">${lang === 'ar' ? 'إبداع' : 'ebda3'}</div><div class="chat"><div class="bub">${lines.map(fmt).join('')}<div class="t">${w.time}</div></div></div><div class="leg"><p>${(after ? w.leg : w.legB)[0]}</p><p>${(after ? w.leg : w.legB)[1]}</p></div></body></html>`;
    const ctx = await b.newContext({ viewport: { width: 360, height: 800 }, deviceScaleFactor: 2 }); const page = await ctx.newPage(); const errs = []; page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    await page.setContent(html, { waitUntil: 'networkidle' }); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(800);
    let H = await page.evaluate(() => Math.ceil(document.body.getBoundingClientRect().height)); await page.setViewportSize({ width: 360, height: H }); await page.waitForTimeout(300); H = await page.evaluate(() => Math.ceil(document.body.getBoundingClientRect().height)); await page.setViewportSize({ width: 360, height: H }); await page.waitForTimeout(300);
    const sw = await page.evaluate(() => document.documentElement.scrollWidth);
    const marks = await page.evaluate(() => [...document.querySelectorAll('.mark')].map((e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }));
    const png = await page.screenshot({ clip: { x: 0, y: 0, width: 360, height: H } });
    const svg = `<svg width="720" height="${H * 2}" xmlns="http://www.w3.org/2000/svg">${marks.map((r) => `<rect x="${(r.x - 4) * 2}" y="${(r.y - 2) * 2}" width="${(r.w + 8) * 2}" height="${(r.h + 4) * 2}" rx="12" fill="none" stroke="#111" stroke-width="4" stroke-dasharray="14 9"/>`).join('')}</svg>`;
    const name = after ? `r14-message-${lang}-360.png` : `r14-before-${lang}-360.png`;
    fs.writeFileSync(path.join(IMG, name), await sharp(png).composite([{ input: Buffer.from(svg) }]).png().toBuffer());
    console.log(name, 'H', H, 'scrollWidth', sw, errs); await ctx.close();
  }
  await b.close();
})();
