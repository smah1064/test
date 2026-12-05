// The WhatsApp message for pieces of two orders, as the printer's phone shows it (drawn like card 21's c4b-2-message).
// Lines come from two REAL one-order messages built by my local server (POD-1010's three pieces, POD-1029's piece) plus the spec's new lines.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const sharp = require('/home/user/test/node_modules/sharp');
const IMG = '/home/user/test/docs/uiux/work/2026-12-05-several-orders-send/img'; const SC = '/tmp/claude-0/s/648517087483/scratchpad/several/';
const FD = '/home/user/test/public/fonts/files/';
const FONTS = [['arabic', 400], ['arabic', 700], ['latin', 400], ['latin', 700]].map(([s, w]) => `@font-face{font-family:"Cairo";font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(FD + `cairo-${s}-${w}-normal.woff2`).toString('base64')}) format("woff2");}`).join('');
const dig = (s, lang) => (lang === 'ar' ? String(s).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]) : String(s));
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
(async () => {
  const b = await chromium.launch();
  for (const lang of ['ar', 'en']) {
    const A = fs.readFileSync(SC + `msg-${lang}-0.txt`, 'utf8').replace(/https?:\/\/\S+/g, 'https://…').split('\n');
    const B = fs.readFileSync(SC + `msg-${lang}-1.txt`, 'utf8').replace(/https?:\/\/\S+/g, 'https://…').split('\n');
    const star = (l) => l.startsWith('*') ; const hasK = (l, k) => l.startsWith(`*${k}`);
    const iOrderA = A.findIndex((l) => /POD-1010/.test(l));
    const hello = A.slice(0, 2); const expressLine = A.find((l) => /⚡/.test(l)); const dueLine = A.find((l) => /📅/.test(l));
    const exp = A.find((l) => /^[^*]*(روابط|Download links)/.test(l)); const thanks = lang === 'ar' ? 'شكرًا!' : 'Thank you!';
    // pieces of order A (three blocks), renumbered through the whole message (4 pieces)
    const aPieces = []; let cur = null;
    for (const l of A.slice(iOrderA + 1)) { if (/^\*(القطعة|Piece) [\d٠-٩]+/.test(l)) { cur = [l]; aPieces.push(cur); } else if (cur && l && !/^(روابط|Download links|شكرًا|Thank)/.test(l)) cur.push(l); }
    const bOrderLine = B.find((l) => /POD-1029/.test(l)); const iB = B.indexOf(bOrderLine);
    const bProd = (B.find((l) => /^\*(المنتج|Product):\*/.test(l)) || '').replace(/^\*[^*]+:\*\s*/, '');
    const bLines = B.slice(iB + 1).filter((l) => l && !/^\*(المنتج|Product):/.test(l) && !/^(روابط|Download links|شكرًا|Thank)/.test(l));
    const total = 4;
    const head = (i, p) => (lang === 'ar' ? `*القطعة ${dig(i, lang)} من ${dig(total, lang)}: ${p}*` : `*Piece ${i} of ${total}: ${p}*`);
    const renum = (blk, i) => { const name = blk[0].replace(/^\*(?:القطعة|Piece) [\d٠-٩]+ (?:من|of) [\d٠-٩]+: /, '').replace(/\*$/, ''); return [head(i, name), ...blk.slice(1)]; };
    const lines = [...hello, '',
      '[[' + (lang === 'ar' ? `*المجموع:* ${dig(total, lang)} قطع من طلبين` : `*Total:* ${total} pieces from 2 orders`) + ']]', '',
      dueLine, '',
      '[[' + (lang === 'ar' ? `*الطلب:* POD-1010 · ${dig(3, lang)} قطع` : `*Order:* POD-1010 · 3 pieces`) + ']]',
      ...(expressLine ? ['[[' + expressLine + ']]'] : []), '',
      ...aPieces.flatMap((blk, i) => [...renum(blk, i + 1), '']),
      '[[' + (lang === 'ar' ? `*الطلب:* POD-1029 · قطعة واحدة` : `*Order:* POD-1029 · 1 piece`) + ']]', '',
      head(4, bProd), ...bLines.map((l) => l), '',
      exp, thanks];
    const fmt = (l) => { let ring = false; if (l.startsWith('[[')) { ring = true; l = l.slice(2, -2); } const h = esc(l).replace(/\*([^*]+)\*/g, '<b>$1</b>').replace(/(https:\/\/…)/g, '<span class="lk" dir="ltr">$1</span>'); return `<div class="ln${ring ? ' mark' : ''}">${h || '&nbsp;'}</div>`; };
    const html = `<!doctype html><html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><style>${FONTS}</style>
<style>body{margin:0;background:#efeae2;font-family:"Cairo",sans-serif;color:#111b21}
.top{background:#f0f2f5;border-bottom:1px solid #d1d7db;padding:12px 16px;font-weight:700;font-size:15px}
.chat{padding:14px 10px 18px}.bub{background:#fff;border-radius:10px;border-start-start-radius:2px;padding:8px 10px 6px;margin-inline-end:28px;font-size:14px;line-height:1.55;box-shadow:0 1px .5px rgba(11,20,26,.13)}
.ln{white-space:pre-wrap;overflow-wrap:anywhere}.lk{color:#027eb5}.leg{margin:6px 14px 18px;padding:10px 12px;border:1px solid #9aa4b0;border-radius:12px;background:#fff;font-size:13px;line-height:1.5}.leg p{margin:0}.leg p+p{margin-top:4px;color:#3a4350}.t{font-size:11px;color:#667781;text-align:end;margin-top:2px}</style></head>
<body><div class="top">إبداع</div><div class="chat"><div class="bub">${lines.map(fmt).join('')}<div class="t">${lang === 'ar' ? '٣:٣٢ م' : '3:32 pm'}</div></div></div><div class="leg"><p>${lang === 'ar' ? 'العلامات بتوضّح السطور الجديدة بس، مش جزء من الرسالة.' : 'The marks show the new lines only; they are not part of the message.'}</p><p>${lang === 'ar' ? 'الرسالة دي مثال: ٤ قطع من طلبين <span style="white-space:nowrap">(POD-1010، POD-1029)</span>.' : 'This sample message has 4 pieces from 2 orders <span style="white-space:nowrap">(POD-1010, POD-1029)</span>.'}</p></div></body></html>`;
    const ctx = await b.newContext({ viewport: { width: 360, height: 800 }, deviceScaleFactor: 2 }); const page = await ctx.newPage(); const errs = []; page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    await page.setContent(html, { waitUntil: 'networkidle' }); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(800);
    let H = await page.evaluate(() => Math.ceil(document.body.getBoundingClientRect().height)); await page.setViewportSize({ width: 360, height: H }); await page.waitForTimeout(300); H = await page.evaluate(() => Math.ceil(document.body.getBoundingClientRect().height)); await page.setViewportSize({ width: 360, height: H }); await page.waitForTimeout(300);
    const marks = await page.evaluate(() => [...document.querySelectorAll('.mark')].map((e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }));
    const png = await page.screenshot({ clip: { x: 0, y: 0, width: 360, height: H } });
    const svg = `<svg width="720" height="${H * 2}" xmlns="http://www.w3.org/2000/svg">${marks.map((r) => `<rect x="${(r.x - 4) * 2}" y="${(r.y - 2) * 2}" width="${(r.w + 8) * 2}" height="${(r.h + 4) * 2}" rx="12" fill="none" stroke="#111" stroke-width="4" stroke-dasharray="14 9"/>`).join('')}</svg>`;
    fs.writeFileSync(path.join(IMG, `s5-message-${lang}-360.png`), await sharp(png).composite([{ input: Buffer.from(svg) }]).png().toBuffer());
    console.log(lang, 'H', H, errs); await ctx.close();
  }
  await b.close();
})();
