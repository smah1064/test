'use strict';

// QA #101, the kids' book page without a browser (test/e2e/book-qa101.e2e.js drives it in one): the new words exist
// in both languages and keep the house rules, and the book made on this device comes back on the next visit, or
// quietly doesn't when the site says it is ordered or gone.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const read = (f) => fs.readFileSync(path.join(__dirname, '../public', f), 'utf8');

/** A fake element: takes whatever book.js sets on it (as test/qa-misc4.test.js). */
function fakeEl() {
  const attrs = {};
  return {
    hidden: false, textContent: '', innerHTML: '', value: '', checked: false, disabled: false, style: {}, dataset: {},
    classList: { toggle() {}, add() {}, remove() {}, contains: () => false },
    addEventListener() {}, insertAdjacentHTML() {}, querySelectorAll: () => [], querySelector: () => null,
    setAttribute(k, v) { attrs[k] = String(v); }, getAttribute: (k) => (k in attrs ? attrs[k] : null),
    getContext: () => new Proxy({}, { get: () => () => {} }), getBoundingClientRect: () => ({ top: 0, width: 100 }),
  };
}
/**
 * book.js on a page with i18n.js + common.js. `kept`: what this device remembers for the book ('pod-book-space-hero');
 * `design`: what the site answers for a remembered book (an object, or a status to refuse with).
 */
async function loadBookPage({ lang = 'ar', kept = null, design = null, cart = [] } = {}) {
  const store = { 'pod-lang': lang, ...(kept ? { 'pod-book-space-hero': JSON.stringify(kept) } : {}) };
  const localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
  const els = {};
  const document = {
    readyState: 'complete', documentElement: {}, body: null, title: '',
    getElementById: (id) => (els[id] = els[id] || fakeEl()),
    querySelector: () => null, querySelectorAll: () => [], createElement: fakeEl, addEventListener() {}, dispatchEvent() {},
  };
  const window = { addEventListener() {}, scrollTo() {}, scrollY: 0 };
  const context = {
    window, document, localStorage, sessionStorage: localStorage, location: { search: '?b=space-hero', href: '' }, URLSearchParams,
    matchMedia: () => ({ matches: false }), setTimeout, clearTimeout, setInterval, clearInterval, console,
    CustomEvent: class { constructor(type, init) { Object.assign(this, { type }, init); } },
  };
  vm.runInNewContext(read('js/i18n.js'), context);
  // (The order page's own words: the "Now" line and an item's review box.)
  vm.runInNewContext(read('js/i18n-aftercare.js'), context);
  vm.runInNewContext(read('js/i18n-proof.js'), context);
  vm.runInNewContext(read('js/common.js'), context);
  const POD = window.POD;
  const n = (en, ar) => ({ en, ar });
  const product = { id: 'storybook', kind: 'book', book: 'space-hero', name: n('Space hero', 'بطل الفضاء'), basePrice: 500, sizes: [{ id: 'soft', label: n('Softcover', 'غلاف عادي'), surcharge: 0 }] };
  const book = { id: 'space-hero', pages: 3, questions: [], title: n('{name} in space', '{name} في الفضاء'), blurb: n('A story', 'حكاية'), ai: true };
  const asked = [];
  Object.assign(POD, {
    loadCatalog: async () => ({ products: [product] }),
    api: async (url, options = {}) => {
      if (!url.startsWith('/api/books/designs/')) return book;
      asked.push({ url, key: (options.headers || {})['x-edit-token'] });
      if (typeof design === 'number') throw Object.assign(new Error('refused'), { status: design });
      if (design === 'offline') throw Object.assign(new Error('no connection'), { network: true });
      return design;
    },
    getCart: () => cart,
    getSaved: () => [],
    sizeNote: () => '',
    toast() {},
  });
  context.POD = POD;
  vm.runInNewContext(read('js/book.js'), context);
  for (let i = 0; i < 8; i++) await new Promise((r) => setImmediate(r));
  return { POD, els, asked, remembered: () => JSON.parse(store['pod-book-space-hero'] || '{}') };
}

const ID = '11111111-2222-4333-8444-555555555555';
const KEY = 'a'.repeat(48);
const SITE = { id: ID, bookId: 'space-hero', version: 3, aiConsent: true, cartoon: 'ready', size: { id: 'soft' }, answers: { name: 'Yousef' }, lang: 'en' };

test('kids book: the book made on this device comes back on the next visit, asked for with its own key', async () => {
  const page = await loadBookPage({ kept: { answers: { name: 'Yousef' }, size: 'soft', aiConsent: true, design: { id: ID, editToken: KEY, dirty: false } }, design: SITE });
  assert.deepStrictEqual(page.asked, [{ url: `/api/books/designs/${ID}`, key: KEY }]);
  assert.strictEqual(page.els['bk-add'].disabled, false, 'the book can be added to the cart');
  assert.strictEqual(page.els['bk-make'].disabled, true, 'nothing to save');
  assert.strictEqual(page.els['bk-img'].src, `/api/books/designs/${ID}/pages/0.jpg?v=3`);
  assert.strictEqual(page.els['bk-photo-saved'].hidden, false);
  assert.strictEqual(page.els['bk-again'].hidden, false, '"Start a new book" is offered');
  assert.strictEqual(page.els['bk-again-note'].hidden, false);
  assert.strictEqual(page.els['bk-cartoon'].hidden, true);
  assert.deepStrictEqual(page.remembered().design, { id: ID, editToken: KEY, dirty: false }, 'still remembered');

  // A drawing our side couldn't make: still said after the refresh, with "Try again"; the photo's fault: no button.
  const later = await loadBookPage({ kept: { answers: {}, aiConsent: true, design: { id: ID, editToken: KEY } }, design: { ...SITE, cartoon: 'failed', cartoonWhy: 'later' } });
  assert.strictEqual(later.els['bk-cartoon'].hidden, false);
  assert.strictEqual(later.els['bk-cartoon-text'].textContent, 'الرسم مش متاح دلوقتي، فالمعاينة بالصورة. جرّب كمان شوية.');
  assert.strictEqual(later.els['bk-cartoon-retry'].hidden, false);
  const photo = await loadBookPage({ kept: { answers: {}, aiConsent: true, design: { id: ID, editToken: KEY } }, design: { ...SITE, cartoon: 'failed', cartoonWhy: 'photo' } });
  assert.strictEqual(photo.els['bk-cartoon-text'].textContent, 'ما قدرناش نرسم الكرتون المرة دي، فالمعاينة بالصورة. جرّب صورة تانية واضحة والوش للكاميرا.');
  assert.strictEqual(photo.els['bk-cartoon-retry'].hidden, true);

  // Typed after the book was made, then a refresh: what was typed stays and is saved with "Update my book".
  const typed = await loadBookPage({ kept: { answers: { name: 'Omar' }, size: 'soft', design: { id: ID, editToken: KEY, dirty: true } }, design: SITE });
  assert.strictEqual(typed.els['bk-make'].disabled, false);
  assert.strictEqual(typed.els['bk-title'].textContent, 'Omar في الفضاء');
});

test('kids book: a remembered book that was ordered, is gone, or is in the cart: quietly the empty form; no connection keeps it for later', async () => {
  const kept = { answers: { name: 'Yousef' }, size: 'soft', design: { id: ID, editToken: KEY } };
  for (const status of [403, 404]) {
    const page = await loadBookPage({ kept, design: status });
    assert.strictEqual(page.asked.length, 1);
    assert.strictEqual(page.els['bk-add'].disabled, true, `${status}: no book on screen`);
    assert.strictEqual(page.els['bk-again'].hidden, true);
    assert.strictEqual(page.els['bk-img'].src, '/api/books/space-hero/sample/0.jpg?lang=en');
    assert.strictEqual(page.els['bk-title'].textContent, 'Yousef في الفضاء', 'the answers stay');
    assert.deepStrictEqual(page.remembered(), { answers: { name: 'Yousef' }, lang: 'en', size: 'soft', aiConsent: false }, 'forgotten');
  }
  // In the cart: it is opened from there (and the site isn't asked).
  const inCart = await loadBookPage({ kept, design: SITE, cart: [{ designId: ID, bookId: 'space-hero', editToken: KEY }] });
  assert.deepStrictEqual(inCart.asked, []);
  assert.strictEqual(inCart.els['bk-add'].disabled, true);
  assert.strictEqual(inCart.remembered().design, undefined);
  // No connection, or the site busy: the empty form now, and still remembered for the next visit.
  for (const design of ['offline', 500]) {
    const page = await loadBookPage({ kept, design });
    assert.strictEqual(page.els['bk-add'].disabled, true);
    assert.deepStrictEqual(page.remembered().design, kept.design);
  }
});

test('kids book: the new words are there in both languages and keep the house rules', async () => {
  const words = {};
  for (const lang of ['en', 'ar']) {
    words[lang] = (await loadBookPage({ lang })).POD.t;
  }
  const KEYS = ['book.badPhoto', 'book.rotate', 'book.drawing', 'book.drawingNote', 'book.makingNote', 'book.waitLong', 'book.waitTime', 'book.cancel', 'book.cancelled',
    'book.cartoonLater', 'book.cartoonRetry', 'book.restored', 'book.startNew', 'book.startNewAsk', 'book.startNewText', 'book.privacyAi', 'book.afterOrder',
    'track.now.changesBook', 'item.changesBook'];
  for (const k of KEYS) {
    const [en, ar] = [words.en(k, { time: '0:05' }), words.ar(k, { time: '٠:٠٥' })];
    assert.notStrictEqual(en, k, `${k}: English`);
    assert.notStrictEqual(ar, k, `${k}: Arabic`);
    assert.match(ar, /[؀-ۿ]/, `${k}: Arabic words`);
    assert.doesNotMatch(ar, /المتجر|محل|المالك/, k);
    assert.doesNotMatch(en, /\bowner\b|\bshop\b|\bstore\b/i, k);
    assert.doesNotMatch(ar, /[0-9٠-٩]\s*·|·\s*[0-9٠-٩]/, `${k}: no "·" next to digits`);
    assert.doesNotMatch(`${en} ${ar}`, /cash on delivery|الدفع عند الاستلام|كاش/i, k);
  }
  // The wait no longer says "about 30 seconds"; WebP is named; Google is named with the AI drawing ticked.
  assert.doesNotMatch(`${words.en('book.drawing')} ${words.ar('book.drawing')}`, /30|٣٠/);
  assert.strictEqual(words.en('book.badPhoto'), 'Please choose a JPG, PNG or WebP photo.');
  assert.match(words.en('book.privacyAi'), /sent to Google's image service to be drawn/);
  assert.match(words.ar('book.privacyAi'), /بتتبعت لخدمة الصور بتاعة Google/);
  // What is promised about deleting the photo is as it was.
  assert.strictEqual(words.en('book.privacy'), "Your child's photo is used only to print this book and is deleted automatically 30 days after the book is shipped (or after 7 days if you don't order).");
  assert.strictEqual(words.en('track.now.changesBook'), 'A change is needed: see the item below. We’ll get in touch and change it.');
  assert.strictEqual(words.ar('item.changesBook'), 'هنتواصل معاك ونعدّلها.');

  // The page: zoom to 8×, a turn button, the wait's Cancel, and the tick's note in the cart.
  const html = read('book.html');
  assert.match(html, /id="bk-zoom" min="1" max="8"/);
  assert.match(html, /id="bk-rotate"[^>]*data-i18n-aria="book\.rotate"/);
  assert.match(html, /id="busy-cancel" data-i18n="book\.cancel"/);
  assert.match(read('cart.html'), /id="proof-ok-book"[^>]*data-i18n="book\.afterOrder" hidden/);
});
