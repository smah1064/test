// Designer B: the scale check, from the frames report (DOM boxes measured in each frame by b-frames.js).
const r = require(process.argv[2]);
const ref = { living: ['sofa', 200], bedroom: ['bed', 160] };
for (const x of r) {
  const k = x.k;
  const lines = [];
  const cm = x.piece && x.file.match(/^v1[78]/) ? null : null;
  if (x.sofa) lines.push(`sofa ${x.sofa.w} px / 200 cm = ${(x.sofa.w / 200).toFixed(3)} px/cm`);
  if (x.bed) lines.push(`bed ${x.bed.w} px / 160 cm = ${(x.bed.w / 160).toFixed(3)} px/cm`);
  if (x.can) lines.push(`can ${x.can.w}×${x.can.h} px / 6.6×11.5 cm = ${(x.can.w / 6.6).toFixed(3)}, ${(x.can.h / 11.5).toFixed(3)} px/cm`);
  if (x.slippers) lines.push(`slippers ${x.slippers.h} px / 28 cm = ${(x.slippers.h / 28).toFixed(3)} px/cm`);
  lines.push(`piece ${x.piece.w}×${x.piece.h} px`);
  console.log(`${x.file}  k=${k}  ${lines.join(' | ')}`);
}
