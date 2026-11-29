'use strict';

// "Get help" on the customer's side (owner's option B, 29 Nov): the order page's help box once the order has shipped
// or been delivered ("I have a problem with an item" within 7 days of delivery, "I have another problem with the
// order" always), the report form (a sheet on a phone, a dialog on a computer), the report's card with its steps, and
// the account's «مساعدة» button. Static checks on the files and words, and the shared helpers (js/i18n-help.js) run
// with the site's own POD in both languages. The browser test is test/e2e/help.e2e.js.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const read = (f) => fs.readFileSync(path.join(__dirname, '../public', f), 'utf8');
const HELP_JS = read('js/i18n-help.js');
const ORDER = read('order.html');
const ACCOUNT = read('account.html');
const ACCOUNT_JS = read('js/account.js');
const CSS = read('css/help.css');

/** The pages' scripts as the order page loads them, with a stand-in for the browser: the real POD, PODAftercare, PODHelp. */
function load(lang) {
  const store = { 'pod-lang': lang };
  const localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
  const document = { readyState: 'complete', documentElement: {}, body: null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, dispatchEvent() {} };
  const window = { addEventListener() {} };
  const context = { window, document, localStorage, sessionStorage: localStorage, setTimeout() {}, clearTimeout() {}, CustomEvent: class { constructor(type, init) { Object.assign(this, { type }, init); } }, console };
  for (const f of ['js/i18n.js', 'js/i18n-aftercare.js', 'js/i18n-help.js', 'js/common.js']) vm.runInNewContext(read(f), context, { filename: f });
  return window;
}
const AR = load('ar');
const EN = load('en');
const H = EN.PODHelp;
const S = EN.POD_STRINGS;
const HELP_KEYS = Object.keys(S).filter((k) => k.startsWith('help.'));
/** A value from the page's scripts (another realm) as plain data, for deepStrictEqual. */
const plain = (x) => JSON.parse(JSON.stringify(x));

// ---------- An order as GET /api/orders/:id gives it (the fields the help parts read) ----------
const item = (id, extra = {}) => ({
  id, productName: { en: 'Mug', ar: 'مج' }, color: { name: { en: 'White', ar: 'أبيض' } }, size: { label: { en: '11 oz', ar: '١١ أونصة' } },
  sides: [{ name: { en: 'Front', ar: 'أمام' }, previewUrl: `/files/designs/${id}/front-preview.png` }], copies: 1, kind: 'product', ...extra,
});
function order(over = {}) {
  return {
    id: '7f1c2a54-0000-4000-8000-000000000001', key: 'Key_key-1234567890123', number: 'POD-1042', status: 'delivered', cancelled: null,
    items: [item('it-1'), item('it-2', { productName: { en: 'T-shirt', ar: 'تيشيرت' }, copies: 3 })],
    help: { open: true, until: '2026-12-06T10:00:00.000Z' }, problems: [], ...over,
  };
}
const problem = (over = {}) => ({
  id: 'a1b2c3d4e5f6', at: '2026-11-29T08:05:00.000Z', itemId: 'it-1', kind: 'damaged', note: '', status: 'new', resolution: null,
  photos: [], notes: [], history: [{ status: 'new', at: '2026-11-29T08:05:00.000Z' }], ...over,
});

// ---------- Words ----------
test('every new word is in English and Egyptian Arabic, with the same placeholders', () => {
  assert.ok(HELP_KEYS.length > 60, `${HELP_KEYS.length} words`);
  const holes = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
  for (const k of HELP_KEYS) {
    const [en, ar] = S[k];
    assert.ok(en && ar, k);
    assert.doesNotMatch(en, /[؀-ۿ]/, `${k}: English has no Arabic`);
    assert.match(ar, /[؀-ۿ]/, `${k}: Arabic`);
    assert.strictEqual(holes(en), holes(ar), `${k}: the same placeholders`);
  }
});

test("the words follow the site's rules: never «محل» or «صاحب الموقع», no «·» next to digits, nothing about VAT or cash on delivery", () => {
  const NUM = /[0-9٠-٩]\s*·|·\s*[0-9٠-٩]|\{\w+\}\s*·|·\s*\{\w+\}/;
  const FORMAL = /هل تريد|سيتم|تعذّر|تعذر|يمكنك|لم يتم|لا يوجد|لا توجد|جارٍ|جاري |الآن|حاليًا|يتجاوز|سيظهر/;
  for (const k of HELP_KEYS) {
    const [en, ar] = S[k];
    assert.doesNotMatch(ar, /محل(?!ي)|صاحب الموقع|أصحاب الموقع/, k);
    assert.doesNotMatch(en, /\b(the|an|shop) owners?\b/i, k);
    assert.doesNotMatch(ar, NUM, `${k}: no «·» next to a number in Arabic`);
    assert.doesNotMatch(ar, FORMAL, `${k}: Egyptian Arabic, not formal`);
    assert.doesNotMatch(`${en} ${ar}`, /\bVAT\b|tax|ضريبة|القيمة المضافة/i, k);
    assert.doesNotMatch(`${en} ${ar}`, /cash|on delivery|كاش|عند الاستلام|الدفع عند/i, `${k}: nothing that depends on cash on delivery`);
    assert.doesNotMatch(`${en} ${ar}`, /واتسابي/, k);
  }
});

test('the approved words, as the owner saw them (option B, 29 Nov)', () => {
  const want = {
    'help.button': ['Get help', 'مساعدة'],
    'help.title': ['Need help with your order?', 'محتاج مساعدة في طلبك؟'],
    'help.itemRow': ['I have a problem with an item', 'عندي مشكلة في قطعة'],
    'help.itemRowSub': ['We make it again or give your money back', 'هنعملها تاني أو نرجّعلك فلوسك'],
    'help.otherRow': ['I have another problem with the order', 'عندي مشكلة تانية في الطلب'],
    'help.otherRowSub': ['Talk to us', 'كلّمنا'],
    'help.within': ['Tell us within 7 days of delivery. No need to send the piece back.', 'قولنا خلال ٧ أيام من الاستلام. مش محتاج ترجّع القطعة.'],
    'help.itemLink': ['Problem with this item?', 'فيه مشكلة في القطعة دي؟'],
    'help.kind.print': ["The print doesn't match the design", 'الطباعة مش زي التصميم'],
    'help.kind.damaged': ['Arrived broken or damaged', 'وصلت مكسورة أو فيها عيب'],
    'help.kind.wrong': ['Wrong size or colour', 'مقاس أو لون غلط'],
    'help.kind.missing': ['A piece is missing', 'قطعة ناقصة'],
    'help.kind.other': ['Something else', 'حاجة تانية'],
    'help.photosHint': ['A clear photo helps us fix it faster.', 'صورة واضحة بتساعدنا نحلها أسرع.'],
    'help.send': ['Send to ebda3', 'ابعت لإبداع'],
    'help.sent': ["We got it. We'll reply on WhatsApp within one working day.", 'وصلتنا. هنرد عليك على واتساب خلال يوم عمل.'],
    'help.step.sent': ['Sent', 'اتبعتت'],
    'help.step.looking': ["We're looking at it", 'بنراجعها'],
    'help.step.solved': ['Solved', 'اتحلت'],
    'help.res.remade': ["We'll make it again and send it to you", 'هنعملها تاني ونبعتهالك'],
    'help.res.refunded': ['We gave your money back', 'رجّعنالك فلوسك'],
    'help.res.none': ['Solved', 'اتحلت'],
    'help.addMore': ['Add a photo or a note', 'زوّد صورة أو ملاحظة'],
    'help.chatWa': ['Chat on WhatsApp', 'كلّمنا على واتساب'],
  };
  for (const [k, v] of Object.entries(want)) assert.deepStrictEqual(Array.from(S[k]), v, k);
  // Counted: 1, 2, 3–10, 11 and up.
  for (const f of ['one', 'two', 'few', 'many']) assert.ok(S[`help.photosLeft.${f}`], f);
  assert.strictEqual(AR.POD.plural('help.photosLeft', 3), 'تقدر تزوّد ٣ صور كمان.');
  assert.strictEqual(AR.POD.plural('help.photosLeft', 2), 'تقدر تزوّد صورتين كمان.');
  assert.strictEqual(EN.POD.plural('help.photosLeft', 1), 'You can add 1 more photo.');
  // An engraved or cut piece isn't "printed" (QA #4).
  assert.strictEqual(EN.POD.tMade('help.kind.print', null, { process: 'engrave' }), "It doesn't match the design");
});

// ---------- The pages load them ----------
test('the order page and the account load the words after i18n-aftercare.js and before common.js; the order page its styles', () => {
  for (const [name, html] of [['order.html', ORDER], ['account.html', ACCOUNT]]) {
    const at = (f) => html.indexOf(`<script src="/js/${f}"></script>`);
    assert.ok(at('i18n-help.js') > at('i18n-aftercare.js') && at('i18n-aftercare.js') > 0, `${name}: after i18n-aftercare.js`);
    assert.ok(at('i18n-help.js') < at('common.js'), `${name}: before common.js`);
  }
  assert.match(ORDER, /<link rel="stylesheet" href="\/css\/help\.css">/);
  // The file only registers words and helpers when it loads (nothing about the page yet).
  assert.doesNotMatch(HELP_JS.replace(/async function shrink[\s\S]*?\n {2}\}\n/, ''), /document\.|addEventListener/);
});

// ---------- When the help shows ----------
test('the help box: shipped or delivered and not cancelled; reporting within the 7 days, 5 reports at most', () => {
  assert.strictEqual(H.offered(order()), true);
  assert.strictEqual(H.offered(order({ status: 'shipped', help: { open: true, until: null } })), true);
  assert.strictEqual(H.offered(order({ status: 'in_production', help: { open: false, until: null } })), false);
  assert.strictEqual(H.offered(order({ status: 'cancelled', cancelled: { at: '2026-11-20T10:00:00Z' } })), false);
  // (Some items shipped already: the server says help is open.)
  assert.strictEqual(H.offered(order({ status: 'in_production', help: { open: true, until: null } })), true);
  assert.strictEqual(H.canReport(order()), true);
  // After the 7 days: still a help box ("Talk to us"), no new report.
  const late = order({ help: { open: false, until: '2026-11-20T10:00:00.000Z' } });
  assert.strictEqual(H.offered(late), true);
  assert.strictEqual(H.canReport(late), false);
  const five = order({ problems: Array.from({ length: 5 }, (_, i) => problem({ id: `p${i}`, itemId: null, status: 'solved' })) });
  assert.strictEqual(H.canReport(five), false);
  // An older order without the fields (before the server sent them).
  assert.strictEqual(H.canReport({ status: 'delivered', items: [] }), false);
  assert.deepStrictEqual(plain(H.problems({})), []);
});

test("an item's report not solved yet takes what comes next (open report per item, or for the whole order)", () => {
  const o = order({ problems: [problem({ id: 'p1', itemId: 'it-1', status: 'looking' }), problem({ id: 'p2', itemId: 'it-2', status: 'solved' }), problem({ id: 'p3', itemId: null })] });
  assert.strictEqual(H.openProblem(o, 'it-1').id, 'p1');
  assert.strictEqual(H.openProblem(o, 'it-2'), null);
  assert.strictEqual(H.openProblem(o, null).id, 'p3');
  assert.strictEqual(H.openProblem(o, ''), H.openProblem(o, null));
  assert.strictEqual(H.photosLeft(problem({ photos: [{ n: 1 }, { n: 2 }, { n: 3 }] })), 1);
  assert.strictEqual(H.photosLeft(problem({ photos: [1, 2, 3, 4, 5] })), 0);
  assert.strictEqual(H.photosLeft(null), 4);
});

test("the form's checks: the item (when the order has items), what happened, a note for \"Something else\"; adding needs a photo or a note", () => {
  assert.strictEqual(H.check({ itemCount: 2, itemId: null, kind: 'print', note: '' }), 'help.pickItem');
  assert.strictEqual(H.check({ itemCount: 2, itemId: 'it-1', kind: null, note: '' }), 'help.pickKind');
  assert.strictEqual(H.check({ itemCount: 2, itemId: 'it-1', kind: 'bogus', note: '' }), 'help.pickKind');
  assert.strictEqual(H.check({ itemCount: 2, itemId: 'it-1', kind: 'other', note: '   ' }), 'help.noteNeeded');
  assert.strictEqual(H.check({ itemCount: 2, itemId: 'it-1', kind: 'other', note: 'the box was wet' }), null);
  assert.strictEqual(H.check({ itemCount: 1, itemId: 'it-1', kind: 'damaged', note: '' }), null);
  assert.deepStrictEqual(plain(H.KINDS), ['print', 'damaged', 'wrong', 'missing', 'other']);
  assert.strictEqual(H.checkAdd({ note: ' ', photos: 0 }), 'help.addNeeded');
  assert.strictEqual(H.checkAdd({ note: '', photos: 1 }), null);
  assert.strictEqual(H.checkAdd({ note: 'more', photos: 0 }), null);
  assert.strictEqual(H.photoProblem({ type: 'application/pdf', size: 10 }), 'help.photoNotImage');
  assert.strictEqual(H.photoProblem({ type: 'image/jpeg', size: 13 * 1024 * 1024 }), 'help.photoTooBig');
  assert.strictEqual(H.photoProblem({ type: '', size: 1000 }), null, 'a phone photo the browser has no type for is tried');
  assert.strictEqual(H.photoProblem({ type: 'image/heic', size: 4e6 }), null);
  assert.strictEqual(H.MAX_PHOTOS, 4);
  assert.strictEqual(H.NOTE_MAX, 1000);
});

test("a report's steps: Sent always done, We're looking at it, Solved, each with its time when it has one", () => {
  const s0 = H.steps(problem());
  assert.deepStrictEqual(plain(s0).map((s) => [s.step, s.done, s.current, s.at]), [['sent', true, true, '2026-11-29T08:05:00.000Z'], ['looking', false, false, null], ['solved', false, false, null]]);
  const s1 = H.steps(problem({ status: 'looking', history: [{ status: 'new', at: '2026-11-29T08:05:00.000Z' }, { status: 'looking', at: '2026-11-29T09:00:00.000Z' }] }));
  assert.deepStrictEqual(plain(s1).map((s) => [s.done, s.current, s.at]), [[true, false, '2026-11-29T08:05:00.000Z'], [true, true, '2026-11-29T09:00:00.000Z'], [false, false, null]]);
  // Solved straight away: "looking" done with no time; solved again after being reopened: its latest time.
  const s2 = H.steps(problem({ status: 'solved', resolution: 'remade', history: [{ status: 'new', at: 'a' }, { status: 'solved', at: 'b' }, { status: 'looking', at: 'c' }, { status: 'solved', at: 'd' }] }));
  assert.deepStrictEqual(plain(s2).map((s) => [s.done, s.current, s.at]), [[true, false, '2026-11-29T08:05:00.000Z'], [true, false, 'c'], [true, true, 'd']]);
  const s3 = H.steps(problem({ status: 'solved', history: [{ status: 'new', at: 'a' }, { status: 'solved', at: 'b' }] }));
  assert.deepStrictEqual(plain(s3).map((s) => s.at), ['2026-11-29T08:05:00.000Z', null, 'b']);
});

// ---------- The HTML (both languages; every customer or server text escaped) ----------
test('the help box: row 1 and the 7-day line only while a problem can be reported; row 2 (WhatsApp) always', () => {
  for (const W of [AR, EN]) {
    const P = W.PODHelp;
    const open = P.boxHtml(order(), { wa: 'https://wa.me/201000000000?text=hi%20%22there%22' });
    assert.match(open, /<button class="help-row" type="button" data-help-new>/);
    assert.match(open, /<a class="help-row" href="https:\/\/wa\.me\/201000000000\?text=hi%20%22there%22" target="_blank" rel="noopener" data-help-wa>/);
    assert.ok(open.includes(W.POD.t('help.within')) && open.includes(W.POD.t('help.itemRowSub')) && open.includes(W.POD.t('help.otherRowSub')));
    assert.match(open, /<h2 id="help-h" tabindex="-1">/);
    const late = P.boxHtml(order({ help: { open: false, until: '2026-11-20T10:00:00.000Z' } }), { wa: 'https://wa.me/1' });
    assert.doesNotMatch(late, /data-help-new|help-within/);
    assert.match(late, /data-help-wa/);
    // (A WhatsApp address with a quote can't break out of its attribute.)
    assert.doesNotMatch(P.boxHtml(order(), { wa: '"><script>' }), /<script>/);
  }
  assert.match(EN.PODHelp.itemLinkHtml({ id: 'x"y' }), /^<button type="button" class="help-item-link" data-help-new data-item="x&quot;y">Problem with this item\?<\/button>$/);
});

test("the report's card: the item, what happened, photos, notes both ways, the steps in Cairo time; customer and server texts escaped", () => {
  const evil = '<img src=x onerror=alert(1)>';
  const p = problem({
    status: 'solved', resolution: 'refunded', note: `${evil}\nsecond line`,
    photos: [{ n: 1, at: '2026-11-29T08:06:00.000Z', url: '/api/orders/o/problems/a1b2c3d4e5f6/photos/1?k=Key' }, { n: 2, url: 'javascript:alert(1)' }],
    notes: [{ at: '2026-11-29T10:00:00.000Z', by: 'shop', text: `Sorry! ${evil}` }, { at: '2026-11-29T10:30:00.000Z', by: 'customer', text: 'thanks' }],
    history: [{ status: 'new', at: '2026-11-29T08:05:00.000Z' }, { status: 'looking', at: '2026-11-29T09:00:00.000Z' }, { status: 'solved', at: '2026-11-29T12:00:00.000Z' }],
  });
  for (const W of [AR, EN]) {
    const { t, date } = W.POD;
    const html = W.PODHelp.reportHtml(order({ problems: [p] }), p, { note: 'help.sent', wa: 'https://wa.me/1?text=a' });
    assert.doesNotMatch(html, /<img src=x/, 'escaped');
    assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt;'));
    assert.doesNotMatch(html, /javascript:/, 'only the shop\'s own photo addresses');
    assert.strictEqual((html.match(/<img [^>]*class|<img src="\/api\//g) || []).length, 1, 'one photo');
    assert.match(html, /<section class="card help-report" id="help-report-a1b2c3d4e5f6" aria-labelledby="help-report-h-a1b2c3d4e5f6">/);
    assert.match(html, /<p class="help-ok" role="status">/);
    for (const k of ['help.reportTitle', 'help.sent', 'help.kind.damaged', 'help.step.sent', 'help.step.looking', 'help.step.solved', 'help.res.refunded', 'help.fromShop', 'help.fromYou', 'help.yourNote']) assert.ok(html.includes(W.POD.esc(t(k))), k);
    for (const at of ['2026-11-29T08:05:00.000Z', '2026-11-29T09:00:00.000Z', '2026-11-29T12:00:00.000Z', '2026-11-29T10:00:00.000Z']) assert.ok(html.includes(W.POD.esc(date(at))), `time ${at}`);
    assert.match(html, /aria-current="step"/);
    // Solved: no "Add a photo or a note"; WhatsApp stays.
    assert.doesNotMatch(html, /data-help-add/);
    assert.match(html, /class="btn btn-whatsapp" href="https:\/\/wa\.me\/1\?text=a"/);
    // The item: its name, colour and size, in the page's language and separator.
    assert.ok(html.includes(W.POD.lang === 'ar' ? 'مج</strong><span class="muted small">أبيض، ١١ أونصة' : 'Mug</strong><span class="muted small">White · 11 oz'));
  }
  const open = problem();
  const html = EN.PODHelp.reportHtml(order({ problems: [open] }), open, { wa: 'https://wa.me/1' });
  assert.match(html, /<button type="button" class="btn" data-help-add="a1b2c3d4e5f6">/);
  assert.doesNotMatch(html, /help-ok/);
  // The team's view of the page: no buttons, no photos (their addresses need the customer's key).
  const team = EN.PODHelp.reportHtml(order({ problems: [p] }), p, { team: true });
  assert.doesNotMatch(team, /<button|btn-whatsapp|help-thumbs/);
  // A report for the whole order (no item).
  assert.match(EN.PODHelp.reportHtml(order(), problem({ itemId: null })), /<strong>The whole order<\/strong>/);
  // Arabic: a piece count with the Arabic comma, never «·» next to its digits.
  const tee = AR.PODHelp.reportHtml(order(), problem({ itemId: 'it-2' }));
  assert.ok(tee.includes('تيشيرت</strong><span class="muted small">أبيض، ١١ أونصة، ٣ قطع'), tee);
  assert.doesNotMatch(tee, /·/);
});

test('the form: item cards and chips as labelled radios, photos with previews and remove buttons, the note, Send to ebda3', () => {
  for (const W of [AR, EN]) {
    const { t, esc } = W.POD;
    const o = order({ problems: [problem({ itemId: 'it-2', status: 'looking' })] });
    const html = W.PODHelp.formHtml(o, { mode: 'new', itemId: null, kind: null, note: '</textarea><script>', photos: [] });
    assert.match(html, /<form class="help-sheet-in" id="help-form" novalidate>/);
    assert.match(html, /<h2 id="help-sheet-h">/);
    assert.match(html, /<button type="button" class="help-x" id="help-x" data-help-close aria-label="[^"]+">/);
    assert.strictEqual((html.match(/<input type="radio" name="help-item"/g) || []).length, 2);
    assert.strictEqual((html.match(/<label class="help-chip"><input type="radio" name="help-kind"/g) || []).length, 5);
    assert.ok(html.includes(`<legend>${esc(t('help.which'))}</legend>`) && html.includes(`<legend>${esc(t('help.what'))}</legend>`));
    assert.match(html, /<input type="file" id="help-file" accept="image\/\*" multiple hidden>/);
    assert.match(html, /<label class="help-note-lbl" for="help-note" id="help-note-lbl">/);
    assert.match(html, /<textarea id="help-note" rows="3" maxlength="1000" dir="auto">&lt;\/textarea&gt;&lt;script&gt;<\/textarea>/);
    assert.match(html, /<p class="help-err" id="help-err" role="alert"><\/p>/);
    assert.ok(html.includes(`${esc(t('help.send'))}</button>`) && html.includes(esc(t('help.replyLine'))));
    assert.ok(html.includes(esc(t('help.photosHint'))));
    assert.doesNotMatch(html, /help-open-note/, 'no item chosen yet');
    // The item that already has a report not solved yet: the notice, with "Add to that report".
    const chosen = W.PODHelp.formHtml(o, { mode: 'new', itemId: 'it-2', kind: 'print', note: '', photos: [] });
    assert.match(chosen, /<div class="help-open-note" role="status">/);
    assert.match(chosen, /id="help-switch" data-help-switch/);
    assert.match(chosen, /value="it-2" checked/);
    assert.match(chosen, /id="help-kind-print" value="print" checked/);
    // Photos: previews, numbered remove buttons; at 4, no "Add a photo".
    const ph = (n) => Array.from({ length: n }, (_, i) => ({ url: `blob:http://x/${i}`, name: `p${i}.jpg` }));
    const two = W.PODHelp.formHtml(o, { mode: 'new', itemId: 'it-1', kind: 'other', note: '', photos: ph(2) });
    assert.strictEqual((two.match(/class="help-prev-x" id="help-rm-\d" data-help-remove="\d" aria-label="/g) || []).length, 2);
    assert.ok(two.includes(esc(t('help.removePhoto', { n: 2 }))));
    assert.match(two, /id="help-pick" data-help-pick/);
    assert.ok(two.includes(esc(t('help.noteOther'))), 'the note is asked for with "Something else"');
    const four = W.PODHelp.formHtml(o, { mode: 'new', itemId: 'it-1', kind: 'print', note: '', photos: ph(4) });
    assert.doesNotMatch(four, /data-help-pick/);
    assert.ok(four.includes(esc(t('help.photosFull'))));
    // Sending: the button says which photo, and stays focusable (aria-disabled, not disabled).
    const busy = W.PODHelp.formHtml(o, { mode: 'new', itemId: 'it-1', kind: 'print', note: '', photos: ph(2), busy: true, progress: { i: 1, n: 2 } });
    assert.match(busy, /id="help-send" aria-disabled="true" aria-busy="true">/);
    assert.ok(busy.includes(esc(t('help.sendingPhoto', { i: 1, n: 2 }))));
  }
});

test('adding to a report (and sending again the photos that failed): the item and what happened, the photos left, Done', () => {
  const p = problem({ photos: [{ n: 1, url: '/api/x' }] });
  const o = order({ problems: [p] });
  const add = EN.PODHelp.formHtml(o, { mode: 'add', pid: p.id, note: '', photos: [] });
  assert.match(add, /<h2 id="help-sheet-h">Add a photo or a note<\/h2>/);
  assert.match(add, /You can add 3 more photos\./);
  assert.doesNotMatch(add, /name="help-item"|name="help-kind"/);
  assert.match(add, /help-about[\s\S]*Mug[\s\S]*Arrived broken or damaged/);
  assert.match(add, />Send<\/button>/);
  const again = EN.PODHelp.formHtml(o, { mode: 'add', pid: p.id, note: '', photos: [{ url: 'blob:x', name: 'a.jpg' }], sent: 'help.sent', failed: ["Photo 2 wasn't added: <b>busy</b>"] });
  assert.match(again, /<p class="help-ok" role="status">We got it\./);
  assert.match(again, /<div class="help-failed" role="alert"><p>Photo 2 wasn&#39;t added: &lt;b&gt;busy&lt;\/b&gt;<\/p><\/div>/);
  assert.match(again, />Add the photo again<\/button>/);
  assert.match(again, /id="help-done" data-help-close>Done<\/button>/);
  const full = EN.PODHelp.formHtml(order({ problems: [problem({ photos: [1, 2, 3, 4].map((n) => ({ n, url: '/api/x' })) })] }), { mode: 'add', pid: p.id, note: '', photos: [] });
  assert.doesNotMatch(full, /data-help-pick/);
  assert.match(full, /This report already has 4 photos\./);
});

test('WhatsApp words: the order number as the site shows it, and the report\'s item and what happened', () => {
  const o = order();
  assert.strictEqual(EN.PODHelp.waText(o), 'Hello! I need help with my order 1042.');
  assert.strictEqual(AR.PODHelp.waText(o), 'أهلًا! محتاج مساعدة في طلبي رقم ١٠٤٢.');
  assert.strictEqual(EN.PODHelp.waReportText(o, problem()), 'Hello! About the problem I reported with my order 1042 (Mug: Arrived broken or damaged).');
  assert.strictEqual(AR.PODHelp.waReportText(o, problem()), 'أهلًا! بخصوص المشكلة اللي بلّغت عنها في طلبي رقم ١٠٤٢ (مج: وصلت مكسورة أو فيها عيب).');
  assert.strictEqual(EN.PODHelp.link(o), '/order?id=7f1c2a54-0000-4000-8000-000000000001&k=Key_key-1234567890123#help');
});

// ---------- The order page ----------
test('the order page: help after the tracking card, the item link while open, the form in-page (a <dialog>), focus kept', () => {
  const script = ORDER.match(/<script>\n {4}\(async \(\) => \{[\s\S]*?\n {4}\}\)\(\);\n {2}<\/script>/);
  assert.ok(script, 'the page script');
  assert.doesNotThrow(() => new vm.Script(script[0].replace(/^<script>|<\/script>$/g, ''), { filename: 'order.html' }), 'it parses');
  assert.match(ORDER, /\$\{timelineHtml\(o\)\}\n {10}\$\{helpHtml\(o\)\}/);
  assert.match(ORDER, /\$\{!team && PODHelp\.canReport\(o\) \? PODHelp\.itemLinkHtml\(item\) : ''\}/);
  assert.match(ORDER, /<div class="help-wrap" id="help">/);
  // The browser's own boxes are never used for it.
  const help = ORDER.slice(ORDER.indexOf('// ---------- Get help'), ORDER.indexOf('// ---------- "Save your orders"'));
  assert.ok(help.length > 2000);
  assert.doesNotMatch(help, /\b(alert|confirm|prompt)\(/);
  assert.match(help, /document\.createElement\('dialog'\)/);
  assert.match(help, /helpSheet\.showModal\(\);\n\s*focusHelpStart\(\);/);
  // Esc closes it (not while sending); closing goes back to what opened it, or to the report just sent.
  assert.match(help, /d\.addEventListener\('cancel', \(e\) => \{ if \(hs && hs\.busy\) e\.preventDefault\(\); \}\);/);
  assert.match(help, /const back = \(st\.from && content\.querySelector\(st\.from\)\) \|\| document\.getElementById\('help-h'\);/);
  // Sending: the report, then each photo (raw image body, the order's key, the page's language); a failed photo keeps the report.
  assert.match(help, /POD\.api\(helpUrl\(\), helpJson\(\{ itemId: st\.itemId, kind: st\.kind, note: st\.note\.trim\(\) \}\)\)/);
  assert.match(help, /fetch\(helpUrl\(pid, 'photos'\), \{ method: 'POST', headers: \{ 'Content-Type': [^}]+'x-lang': POD\.lang, \.\.\.POD\.orderHeaders\(key\) \}, body: blob \}\)/);
  assert.match(help, /POD\.api\(helpUrl\(st\.pid, 'notes'\), helpJson\(\{ text: st\.note\.trim\(\) \}\)\)/);
  assert.match(help, /failed\.push\(\{ ph: st\.photos\[i\], n: i \+ 1, msg: err\.message \}\)/);
  // Opened from the account's «مساعدة» (#help): taken to the box once it is drawn.
  assert.match(help, /if \(helpJumped \|\| location\.hash !== '#help'\) return;/);
  assert.match(ORDER, /placeOffer\(o\);\n {8}helpAfterRender\(\);/);
  // No raw server text in the shared HTML: each `${…}` of a report or item field goes through esc (or is pre-escaped).
  const raw = HELP_JS.match(/\$\{(?:p|x|ph|item|o|st|s)\.[\w.]+\}/g) || [];
  assert.deepStrictEqual(raw.filter((r) => !/^\$\{(st\.busy|s\.done|s\.current)/.test(r)), []);
});

test('the sheet: a dialog on a computer, a sheet from the bottom on a phone; every touch target at least 44 px', () => {
  assert.match(CSS, /dialog\.help-sheet \{[^}]*width: min\(560px, calc\(100vw - 32px\)\)/);
  assert.match(CSS, /@media \(max-width: 640px\) \{\s*dialog\.help-sheet \{ width: 100%; max-width: 100%; max-height: 92vh; margin: auto 0 0; border-radius: 18px 18px 0 0; \}/);
  assert.match(CSS, /html:has\(dialog\.help-sheet\[open\]\) \{ overflow: hidden; \}/);
  const px = (sel, prop) => {
    const m = CSS.match(new RegExp(`(?:^|\\n)${sel.replace(/[.[\]()*]/g, '\\$&')} \\{[^}]*?${prop}: (\\d+)px`));
    assert.ok(m, `${sel} ${prop}`);
    return Number(m[1]);
  };
  for (const [sel, prop] of [['.help-row', 'min-height'], ['.help-item-link', 'min-height'], ['.help-chip', 'min-height'], ['.help-x', 'width'], ['.help-x', 'height'], ['.help-prev-x', 'width'], ['.help-prev-x', 'height'], ['.help-add-photo', 'min-height'], ['.help-report-actions .btn', 'min-height'], ['.help-open-note .btn', 'min-height'], ['.help-pick-item', 'min-height'], ['.help-sheet-foot .btn', 'min-height']]) {
    assert.ok(px(sel, prop) >= 44, `${sel} ${prop}`);
  }
  // The chevron points the way the page reads.
  assert.match(CSS, /\[dir="rtl"\] \.help-chev \{ transform: rotate\(135deg\); \}/);
});

// ---------- My orders (account) ----------
test('My orders: «مساعدة» / "Get help" next to Track and Invoice once shipped or delivered, to the order page\'s help box', () => {
  assert.match(ACCOUNT_JS, /\$\{PODHelp\.offered\(o\) \? `<a class="btn btn-sm" href="\$\{esc\(PODHelp\.link\(o\)\)\}" data-help-link>\$\{esc\(t\('help\.button'\)\)\}<\/a>` : ''\}/);
  const at = (s) => ACCOUNT_JS.indexOf(s);
  assert.ok(at("t('track.invoice')") < at('PODHelp.offered(o)') && at('PODHelp.offered(o)') < at("data-reorder=\""), 'between Invoice and Order again');
  assert.match(ACCOUNT, /\.acct-order-actions \.btn \{ min-height: 44px;/);
  assert.match(AR.PODHelp.link({ id: 'abc', key: 'Key_key-1234567890123' }), /^\/order\?id=abc&k=Key_key-1234567890123#help$/);
  assert.strictEqual(EN.PODHelp.link({ id: 'abc' }), '/order?id=abc#help');
});
