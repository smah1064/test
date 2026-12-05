// Designer B: WCAG 2.x contrast of every text in the room drawing and the QR panel, by script.
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const over = (fg, a, bg) => fg.map((v, i) => Math.round(v * a + bg[i] * (1 - a)));
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return ((x + 0.05) / (y + 0.05)).toFixed(2); };
const T = { ink: '#171a21', ink2: '#4a5160', ink3: '#646b7a', bg: '#f6f7f9', line: '#e3e6ec', neutral: '#eef1f6', card: '#ffffff', accent: '#ca3d1a', walnut: '#6b4a2e', black: '#1d1d1f' };
const rows = [];
for (const [name, under] of [['wall --bg', T.bg], ['floor --line', T.line], ['furniture --tone-neutral-bg', T.neutral], ['cushion --card', T.card], ['panel board (walnut)', T.walnut], ['poster frame (black)', T.black]]) {
  const pillBg = over(hex('#ffffff'), 0.94, hex(under));
  rows.push([`N2 pill text --ink-2 on white .94 over ${name}`, ratio(hex(T.ink2), pillBg)]);
  rows.push([`N2 own pill --accent on white .94 over ${name}`, ratio(hex(T.accent), pillBg)]);
}
rows.push(['ruler numbers --ink-2 (12 px 700) on wall --bg', ratio(hex(T.ink2), hex(T.bg))]);
rows.push(['ruler line / ticks --ink-2 on wall (non-text, 3:1)', ratio(hex(T.ink2), hex(T.bg))]);
rows.push(['tile lines --ink-2 on floor --line (non-text)', ratio(hex(T.ink2), hex(T.line))]);
rows.push(['furniture outline --ink-3 on wall --bg (non-text)', ratio(hex(T.ink3), hex(T.bg))]);
rows.push(['furniture outline --ink-3 on floor --line (non-text)', ratio(hex(T.ink3), hex(T.line))]);
rows.push(['ar.noAr --ink-2 on white', ratio(hex(T.ink2), hex(T.card))]);
rows.push(['caption + roomNote --ink-3 on white', ratio(hex(T.ink3), hex(T.card))]);
rows.push(['QR modules --ink on #fff', ratio(hex(T.ink), hex(T.card))]);
rows.push(['QR line --ink-3 on card white', ratio(hex(T.ink3), hex(T.card))]);
rows.push(['white piece on wall, without edge (why the 1 px edge)', ratio(hex('#ffffff'), hex(T.bg))]);
for (const [k, v] of rows) console.log(v.padStart(6), ' ', k);
