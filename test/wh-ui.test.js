'use strict';

// «المخزن» screens' pure helpers and words (public/js/admin-warehouse*.js, public/js/i18n-admin-warehouse*.js;
// docs/warehouse/how-it-works.md, "The screens"). The parts each person sees, the numbers on the parts' buttons,
// a label's QR read the same way as the server, quantities typed in any digits; every word in both languages with the
// same {placeholders}, Egyptian Arabic and the site's wording rules (suppliers sell blanks and materials, printers &
// workshops make the work), and every key the screens use has its words.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const PUB = path.join(__dirname, '../public/js');
const read = (f) => fs.readFileSync(path.join(PUB, f), 'utf8');
const SRC = read('admin-warehouse.js');
const PART_FILES = fs.readdirSync(PUB).filter((f) => /^admin-warehouse(-[a-z0-9-]+)?\.js$/.test(f)).sort();
const WORD_FILES = fs.readdirSync(PUB).filter((f) => /^i18n-admin-warehouse(-[a-z0-9-]+)?\.js$/.test(f)).sort();
const ALL_SRC = PART_FILES.map(read).join('\n');
const window = {};
vm.runInNewContext(SRC, { window, Intl, Date, Math, JSON, Number, String, Object, Array, Set, Map, encodeURIComponent, decodeURIComponent });
const W = window.AdminWarehouse;
const H = W.helpers;
const plain = (x) => JSON.parse(JSON.stringify(x));
const WORDS = (() => {
  const w = { POD_STRINGS: {} };
  for (const f of WORD_FILES) vm.runInNewContext(read(f), { window: w });
  return w.POD_STRINGS;
})();
const labels = require('../src/wh-labels');

test('loads without a page: the helpers and the register', () => {
  assert.strictEqual(typeof H.viewsFor, 'function');
  assert.strictEqual(typeof W.register, 'function');
  // (Phase 2: «التحويلات» after «صرف», as picture pl-1; shown only with two places or more.)
  assert.deepStrictEqual(plain(H.VIEWS).filter((v) => v.strip !== false).map((v) => v.id), ['home', 'items', 'in', 'out', 'tr', 'ws', 'count', 'buy', 'qr', 'rep'], 'the picture\'s order (wh-1, pl-1)');
  assert.deepStrictEqual(plain(H.VIEWS).find((v) => v.id === 'tr'), { id: 'tr', perm: 'wh', several: true });
  // (Phase 2: «الأماكن» is Management's page, opened from «⚙️ الأماكن» beside the place switcher, not a part of the row.)
  assert.deepStrictEqual(plain(H.VIEWS).find((v) => v.id === 'places'), { id: 'places', perm: 'owner', strip: false });
});

test('the parts each person sees: home always, a part only once its file is on the page, labels need their tick', () => {
  const all = () => true;
  assert.deepStrictEqual(plain(H.viewsFor(all, [])).map((v) => v.id), ['home']);
  assert.deepStrictEqual(plain(H.viewsFor(all, ['qr', 'items'])).map((v) => v.id), ['home', 'items', 'qr']);
  const noLabels = (p) => p !== 'wh.labels';
  assert.deepStrictEqual(plain(H.viewsFor(noLabels, ['items', 'qr'])).map((v) => v.id), ['home', 'items']);
  assert.deepStrictEqual(plain(H.viewsFor(() => false, ['items'])), [], 'no «wh»: nothing');
});

test('the numbers on the parts\' buttons come from the home\'s to-dos (nothing below 1 is shown)', () => {
  assert.deepStrictEqual(plain(H.badges({ toReceive: 2, toIssue: 3, usedWithoutNote: 1, workshopsDue: 0, countsOpen: 1, monthCountDue: true, spotDue: false, toBuy: 5 })), { in: 2, out: 4, ws: 0, tr: 0, count: 2, buy: 5 });
  assert.deepStrictEqual(plain(H.badges(null)), { in: 0, out: 0, ws: 0, tr: 0, count: 0, buy: 0 });
  assert.deepStrictEqual(plain(H.badges({ toReceive: -1, toIssue: 'x', toBuy: '3', trToReceive: 2 })), { in: 0, out: 0, ws: 0, tr: 2, count: 0, buy: 3 });
  // (#282 F16: «المطابع والورش» counts the slips waiting there, each once: due back, to hand over, back to count.)
  assert.strictEqual(H.badges({ workshopsDue: 1, toHand: 2, wsBack: 1, wsTab: 3 }).ws, 3);
  assert.strictEqual(H.badges({ workshopsDue: 1, wsTab: 0 }).ws, 0);
});

test('QA, 3 Dec: the storekeeper\'s role has its words under his name in the menu (not «sh.role.warehouse»)', () => {
  assert.deepStrictEqual(plain(WORDS['sh.role.warehouse']), ['Warehouse', 'المخزن']);
});

test('QA, 3 Dec: «·» never touches an Arabic number (W-72); WhatsApp numbers with «00» or «+» keep their country code', () => {
  assert.strictEqual(H.joinDots(['POD-1042', 'تيشيرت كلاسيك', 'أسود L'], true), 'POD-1042 · تيشيرت كلاسيك · أسود L', 'Latin digits: as the picture');
  assert.strictEqual(H.joinDots(['مطبعة النور', 'مج ×٢', 'POD-7'], true), 'مطبعة النور · مج ×٢، POD-7', 'an Arabic number at the joint: «،»');
  assert.strictEqual(H.joinDots(['جرد', '١٢ سطر'], true), 'جرد، ١٢ سطر');
  assert.strictEqual(H.joinDots(['مطبعة النور', '<bdi>٣</bdi> قطع'], true), 'مطبعة النور، <bdi>٣</bdi> قطع', 'tags are not looked at');
  assert.strictEqual(H.joinDots(['Al Nour', '', null, '3 pieces'], false), 'Al Nour · 3 pieces', 'English keeps « · »; empty parts dropped');
  for (const [typed, want] of [['01012345678', '201012345678'], ['+20 101 234 5678', '201012345678'], ['0020101234 5678', '201012345678'], ['٠١٠١٢٣٤٥٦٧٨', '201012345678'], ['', '']]) assert.strictEqual(H.waNumber(typed), want, typed);
});

test('W-50 a label\'s QR is read the same way as the server makes it', () => {
  for (const [m, v] of [['m-1', 'white|L'], ['carton 20:20', ''], ['m-ع', 'أسود|XL']]) {
    const text = labels.qrText(m, v);
    assert.deepStrictEqual(plain(H.readQr(text)), { materialId: m, variantId: v });
    assert.deepStrictEqual(plain(H.readQr(text)), plain(labels.readQr(text)));
  }
  for (const bad of ['', 'hello', 'WH1:', 'WH1:a:b:c', 'WH2:a:b', 'WH1:%E0%A4%A:x']) assert.strictEqual(H.readQr(bad), null, bad);
});

test('a quantity typed in any digits: Arabic, Persian or English, «٫» or a dot; below the least or not a number is refused', () => {
  assert.strictEqual(H.qtyOf('١٢'), 12);
  assert.strictEqual(H.qtyOf('۳'), 3);
  assert.strictEqual(H.qtyOf('2٫5'), 2.5);
  assert.strictEqual(H.qtyOf(' 1,250 '), 1250);
  assert.strictEqual(H.qtyOf('0.1234'), 0.123);
  assert.strictEqual(H.qtyOf('0'), 0);
  assert.strictEqual(H.qtyOf('0', { min: 1 }), undefined);
  for (const bad of ['', null, undefined, '-1', 'abc', '1e3', '1.2.3']) assert.strictEqual(H.qtyOf(bad), undefined, String(bad));
  assert.strictEqual(H.qtyOf('2000000'), undefined, 'over the most');
});

test('the warehouse\'s days are Cairo\'s', () => {
  // 23:30 UTC on 2 Dec is 01:30 on 3 Dec in Cairo.
  assert.strictEqual(H.todayOf(new Date('2026-12-02T23:30:00Z')), '2026-12-03');
  assert.strictEqual(H.todayOf(new Date('2026-12-02T12:00:00Z')), '2026-12-02');
});

test('the words: both languages, the same {placeholders}, Egyptian Arabic and the site\'s wording', () => {
  const keys = Object.keys(WORDS).filter((k) => k.startsWith('wh.') || k === 'sh.warehouse');
  assert.ok(keys.length > 80, `${keys.length} words`);
  for (const k of keys) {
    const [en, ar] = WORDS[k];
    assert.ok(en && ar, `${k} in both`);
    const ph = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((x) => x[1]).sort().join(',');
    assert.strictEqual(ph(en), ph(ar), `${k}: the same placeholders`);
    assert.ok(!/محل|المتجر|الزبون/.test(ar), `${k}: «الموقع», «العميل»`);
    const NUM = '[0-9٠-٩]|\\{(n|p|due|res|at|shelf|qty|count|left|have|good|spoiled|missing)\\}';
    assert.ok(!new RegExp(`· ?(${NUM})|(${NUM}) ?·`).test(ar), `${k}: no «·» by a number in Arabic (the Arabic zero is a dot too)`);
    // Suppliers only sell blanks and materials; printers & workshops make the work (CLAUDE.md, 30 Nov).
    assert.ok(!/مورد/.test(ar) || !/ورش|مطبع|طباعة/.test(ar) || /الموردين والمطابع|المورد أو المطبعة|المورد أو الورشة/.test(ar), `${k}: a supplier is never a printer or a workshop`);
    assert.ok(!/supplier/i.test(en) || !/workshop|printer/i.test(en) || /suppliers? (and|or) (printers|workshops)/i.test(en), `${k}: "supplier" only for blanks and materials`);
    assert.ok(!/\bsuppliers?\b/i.test(en) || /مورد/.test(ar), `${k}: "supplier" is «مورد»`);
    assert.ok(!/cash on delivery|\bCOD\b/i.test(en) && !/الدفع عند الاستلام/.test(ar), `${k}: prepayment only`);
    assert.ok(!/[«»]/.test(en), `${k}: English quotes with “…” (#135)`);
  }
});

test('every word key the screens use has its words', () => {
  // The ticks («wh», «wh.labels», …: src/roles.js) are not words.
  const PERMS = new Set([...read('admin-roles.js').matchAll(/'(wh\.[a-zA-Z]+)'/g)].map((m) => m[1]));
  const used = new Set([...ALL_SRC.matchAll(/'(wh\.[a-zA-Z0-9.]+)'/g)].map((m) => m[1]).filter((k) => !k.endsWith('.') && !PERMS.has(k)));
  for (const v of plain(H.VIEWS)) used.add(`wh.tab.${v.id}`);
  used.add('wh.lead.home');
  for (const id of [...ALL_SRC.matchAll(/register\('([a-z]+)'/g)].map((m) => m[1])) used.add(`wh.lead.${id}`);
  for (const k of ['blank', 'supply', 'packaging', 'ready']) used.add(`wh.kind.${k}`);
  for (const k of ['stock', 'perOrder', 'house']) used.add(`wh.mode.${k}`);
  for (const k of ['receipt', 'issue', 'bulk', 'handover', 'back', 'return', 'waste', 'count']) used.add(`wh.note.${k}`);
  for (const k of ['printing', 'packing']) used.add(`wh.to.${k}`);
  for (const k of ['month', 'spot', 'free', 'opening']) used.add(`wh.countKind.${k}`);
  // (Words counted by a number: the Arabic forms for 1, 2, 3–10 and 11 or more.)
  for (const f of ['one', 'two', 'few', 'many']) for (const w of ['wh.lines', 'wh.todo.opening', 'wh.in.pieces', 'wh.rep.handovers']) used.add(`${w}.${f}`); // (pieces, hand-overs: #223)
  for (const k of used) assert.ok(WORDS[k], `${k} has words`);
});

test('the shell: «المخزن» in the menu for «wh», its own section, and the older materials item hidden beside it (W-19)', () => {
  const html = fs.readFileSync(path.join(__dirname, '../public/admin.html'), 'utf8');
  assert.match(html, /data-tab="warehouse"/);
  assert.match(html, /<section id="tab-warehouse" hidden>/);
  for (const f of ['css/admin-warehouse.css', 'js/i18n-admin-warehouse.js', 'js/admin-warehouse.js']) assert.ok(html.includes(`/${f}`), f);
  assert.ok(html.indexOf('/js/i18n-admin-warehouse.js') < html.indexOf('/js/admin-warehouse.js'), 'the words before the screen');
  const roles = read('admin-roles.js');
  assert.match(roles, /warehouse: 'wh'/);
  const admin = read('admin.js');
  assert.match(admin, /AdminWarehouse\.init\(/);
  assert.match(admin, /tab === 'warehouse' && window\.AdminWarehouse/);
});

test('the warehouse\'s styles stay inside «المخزن» (no rule leaks to other screens)', () => {
  const css = fs.readFileSync(path.join(__dirname, '../public/css/admin-warehouse.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const sels = [];
  const walk = (s) => {
    let i = 0;
    while (i < s.length) {
      const open = s.indexOf('{', i);
      if (open < 0) break;
      const head = s.slice(i, open).trim();
      let depth = 1;
      let j = open + 1;
      while (j < s.length && depth) { if (s[j] === '{') depth++; else if (s[j] === '}') depth--; j++; }
      const body = s.slice(open + 1, j - 1);
      if (head.startsWith('@media') || head.startsWith('@supports')) walk(body);
      else if (!head.startsWith('@')) sels.push(...head.split(',').map((x) => x.trim()).filter(Boolean));
      i = j;
    }
  };
  walk(css);
  assert.ok(sels.length > 30);
  for (const s of sels) assert.ok(/^(\.whm|#wh-root|\.wh-)/.test(s) || /^:root/.test(s), `«${s}» is inside «المخزن»`);
});
