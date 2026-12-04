'use strict';

// Admin → Activity log and Backups in the new layout (QA #67, stage 5): the screens' pure parts (Cairo days, the
// day groups, the «، » between a line's parts on the Arabic page, order numbers without "#" and left to right, sizes
// and the progress of a backup), their words in both languages, and where the page loads their files.
// No server, no browser: the page's own files run in a sandbox. The screens themselves: test/e2e/admin-activity-s5.e2e.js
// and test/e2e/admin-backup-s5.e2e.js.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const read = (f) => fs.readFileSync(path.join(__dirname, '../public', f), 'utf8');
function load() {
  const window = { POD_STRINGS: {} };
  const ctx = vm.createContext({ window, URLSearchParams, Intl, Date });
  for (const f of ['js/i18n-admin-activity.js', 'js/i18n-admin-backup.js', 'js/admin-activity.js', 'js/admin-backup.js']) vm.runInContext(read(f), ctx, { filename: f });
  return window;
}
const W = load();
const A = W.AdminActivity;
const B = W.AdminBackup;
const plain = (x) => JSON.parse(JSON.stringify(x));

test('activity: the chips ask for Cairo days; lines fall under their day, the newest first', () => {
  assert.strictEqual(A.shiftDay('2026-11-29', -6), '2026-11-23');
  assert.strictEqual(A.shiftDay('2026-03-01', -1), '2026-02-28');
  assert.deepStrictEqual(plain(A.rangeFor('all', '2026-11-29')), { from: '', to: '' });
  assert.deepStrictEqual(plain(A.rangeFor('today', '2026-11-29')), { from: '2026-11-29', to: '2026-11-29' });
  assert.deepStrictEqual(plain(A.rangeFor('week', '2026-11-29')), { from: '2026-11-23', to: '2026-11-29' });
  assert.deepStrictEqual(plain(A.rangeFor('custom', '2026-11-29', '2026-11-01', '2026-11-05')), { from: '2026-11-01', to: '2026-11-05' });
  assert.deepStrictEqual(plain(A.rangeFor('custom', '2026-11-29', 'x', '')), { from: '', to: '' }, 'only real days are sent');
  const day = (at) => at.slice(0, 10);
  const groups = A.groupByDay([{ at: '2026-11-29T10:00' }, { at: '2026-11-29T08:00' }, { at: '2026-11-27T09:00' }], day);
  assert.deepStrictEqual(plain(groups).map((g) => [g.day, g.rows.length]), [['2026-11-29', 2], ['2026-11-27', 1]]);
  assert.deepStrictEqual(plain(A.groupByDay([], day)), []);
});

test('activity: a day\'s heading and a row\'s time, in Cairo and in the page\'s digits', () => {
  assert.strictEqual(A.dayName('2026-11-29', 'ar', '2026-11-30'), 'الأحد، ٢٩ نوفمبر');
  assert.match(A.dayName('2026-11-29', 'en', '2026-11-30'), /^Sunday,? 29 November$/);
  assert.match(A.dayName('2025-12-31', 'en', '2026-01-02'), /2025/, 'the year when it is not this one');
  // 22:30 UTC on the 28th is 00:30 on the 29th in Cairo.
  assert.match(A.timeOf('2026-11-28T22:30:00Z', 'en'), /^12:30 am$/);
  assert.doesNotMatch(A.timeOf('2026-11-28T22:30:00Z', 'ar'), /[0-9]/);
  assert.strictEqual(A.timeOf('nonsense', 'ar'), '');
});

test('activity: «، » between a line\'s parts on the Arabic page; order numbers without "#", left to right; everything escaped', () => {
  assert.strictEqual(A.calm('حالة الشغل: #POD-1001 · مج سيراميك — اتطبع', 'ar'), 'حالة الشغل: #POD-1001، مج سيراميك، اتطبع');
  assert.strictEqual(A.calm('Job status: #POD-1001 · Mug', 'en'), 'Job status: #POD-1001 · Mug', 'English keeps its dot');
  // What someone typed (inside isolates) stays as typed.
  assert.strictEqual(A.calm('ملاحظة: ⁨a · b⁩ · تم', 'ar'), 'ملاحظة: ⁨a · b⁩، تم');
  assert.strictEqual(A.saidHtml('Order #POD-1010 · <b>x</b>', 'en'), 'Order <bdi dir="ltr" class="al-ord">POD-1010</bdi> · &lt;b&gt;x&lt;/b&gt;');
  assert.doesNotMatch(A.saidHtml('"\'&', 'ar'), /["'&](?!amp;|quot;|#39;)/);
});

test('backups: sizes in the unit they read best in, the progress from 0 to 99', () => {
  assert.deepStrictEqual(plain(B.sizeParts(0)), { n: 0, unit: 0 });
  assert.deepStrictEqual(plain(B.sizeParts(512)), { n: 512, unit: 0 });
  assert.deepStrictEqual(plain(B.sizeParts(1434)), { n: 1.4, unit: 1 });
  assert.deepStrictEqual(plain(B.sizeParts(Math.round(8.3 * 1024 * 1024))), { n: 8.3, unit: 2 });
  assert.deepStrictEqual(plain(B.sizeParts(150 * 1024 ** 3)), { n: 150, unit: 3 });
  assert.deepStrictEqual(plain(B.sizeParts(-5)), { n: 0, unit: 0 });
  assert.strictEqual(B.pct({ done: 42, total: 100 }), 42);
  assert.strictEqual(B.pct({ done: 100, total: 100 }), 99, '100 is "ready": the card goes then');
  assert.strictEqual(B.pct({ done: 5 }), 0);
  assert.strictEqual(B.pct(null), 0);
});

test('the words: both languages, the same placeholders, Egyptian Arabic, «الإدارة», never «محل», no "·" by a number', () => {
  const S = W.POD_STRINGS;
  for (const f of ['js/i18n-admin-activity.js', 'js/i18n-admin-backup.js']) {
    const keys = [...read(f).matchAll(/^ {2}'([a-zA-Z.]+)':/gm)].map((m) => m[1]);
    assert.ok(keys.length > 20, f);
    for (const k of keys) {
      const [en, ar] = S[k];
      assert.ok(en && ar, k);
      assert.deepStrictEqual((en.match(/\{\w+\}/g) || []).sort(), (ar.match(/\{\w+\}/g) || []).sort(), `${k}: same placeholders`);
      assert.doesNotMatch(ar, /محل|المتجر|صاحب الموقع|سيتم|يمكنك|لا يوجد|لا توجد|الآن|حاليًا|جاري /, k);
      assert.doesNotMatch(ar, /[0-9٠-٩]\s*·|·\s*[0-9٠-٩]/, k);
      assert.doesNotMatch(en, /\bowner\b|\bshop\b|\bVAT\b/i, k);
    }
  }
  // The approved words (money/README.md, "Wording").
  assert.deepStrictEqual(plain(S['al.csv']), ['Download for Excel', 'نزّل ملف إكسل']);
  assert.deepStrictEqual(['all', 'today', 'week', 'custom'].map((d) => S[`al.d.${d}`][1]), ['الكل', 'النهارده', 'آخر ٧ أيام', 'اختار أيام']);
  assert.deepStrictEqual(plain(S['al.emergency']), ['Emergency sign-in', 'دخول طوارئ']);
  assert.deepStrictEqual(plain(S['bk.make']), ['Make a backup now', 'اعمل نسخة احتياطية دلوقتي']);
  assert.deepStrictEqual(plain(S['bk.notIn']), ['What is not in the file?', 'الملف مافيهوش إيه؟']);
  // The hosting's names only in the fold's line for the developer.
  for (const [k, v] of Object.entries(S)) if (/GitHub|Hostinger/.test(v.join(' '))) assert.strictEqual(k, 'bk.notInDev', k);
});

test('the page loads the screens\' words before the shell and the module scripts, and their styles with the other admin styles', () => {
  const html = read('admin.html');
  const at = (s) => html.indexOf(s);
  const words = at('<script src="/js/i18n-admin-activity.js"></script>');
  assert.ok(words > at('<script src="/js/i18n-admin-roles.js"></script>'), 'after the old words, so its keys win where they meet');
  assert.ok(words > 0 && words < at('<script src="/js/i18n-admin-shell.js"></script>') && words < at('<script src="/js/admin-activity.js"></script>'));
  for (const css of ['admin-activity.css', 'admin-backup.css']) {
    const i = at(`<link rel="stylesheet" href="/css/${css}">`);
    assert.ok(i > at('<link rel="stylesheet" href="/css/admin-roles.css">') && i < at('<style>'), css);
  }
  // No browser boxes on these screens.
  for (const f of ['js/admin-activity.js', 'js/admin-backup.js']) assert.doesNotMatch(read(f), /\b(confirm|prompt|alert)\(/, f);
});
