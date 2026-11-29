// Contact sheet for the lead's own checking: node contact.js <out.png> <height> <file> [<file> ...]
const sharp = require('/home/user/test/node_modules/sharp');
(async () => {
  const [out, hh, ...files] = process.argv.slice(2);
  const H = Number(hh); const tiles = []; let x = 0;
  for (const f of files) {
    const m = await sharp(f).metadata();
    const scale = m.width > 800 ? 620 / m.width : 1;            // computers shrunk, phones 1:1
    let img = sharp(f).extract({ left: 0, top: 0, width: m.width, height: Math.min(m.height, Math.round(H / scale)) });
    if (scale !== 1) img = img.resize({ width: 620 });
    const buf = await img.png().toBuffer(); const mm = await sharp(buf).metadata();
    tiles.push({ input: buf, left: x, top: 0 }); x += mm.width + 12;
  }
  await sharp({ create: { width: x, height: H, channels: 3, background: '#8a8f99' } }).composite(tiles).png().toFile(out);
})();
