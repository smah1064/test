// Parts of the owner's page that depend on option C's write-up and on the judge. Filled in last.
const J = JSON.parse(require('fs').readFileSync(process.env.VERDICT || require('path').join(__dirname, '..', 'judge', 'verdict.json'), 'utf8'));
const SHORT = { before: 'today', a: 'A', b: 'B', c: 'C' };
const FULL = { before: 'Today', a: 'Option A · Warm workshop', b: 'Option B · Crop marks', c: 'Option C · Gift studio' };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

exports.effort = { a: 'Medium, the smallest of the three', b: 'Medium to large', c: 'Medium to large' };
exports.idea = { c: 'The shop becomes the place to make a gift for someone. The home page asks "what\'s the occasion?" and "who is it for?", then leads to ready designs or a product. Calm ivory paper and one deep-green action colour, so the logo\'s pink marks stand out.' };
exports.change = { c: 'A new headline; the home page leads with occasions' };
exports.risk = { c: 'Middle: gifts lead, so business print sits one tap away' };

exports.pageNotes = { c: {
  home: 'A new headline, then "what\'s the occasion?" as photo tiles (Christmas first in season) and "who is it for?", then the sections with their prices. "How it works" stays, lower and shorter.',
  'product-mug': 'Photo first with its views on it, then name, price and sizes, and one list: shipping, delivery time, how to pay, the guarantee. The two ways to start stay in a bar.',
  'product-tshirt': 'Size extras sit in the size line, the size guide is a proper link, and embroidery has its own card.',
  designs: '"All themes" opens the full list; product is a row of picture chips; each card says what it is printed on.',
  design: 'Price and "add to cart" fixed at the bottom; the product folds to one line with "change product"; the guarantee sits on a soft pink panel.',
  checkout: 'Lighter items, a bar with the total that also says what is still missing, the three ways to pay as cards, the guarantee in three points, and the amount on the button.',
  order: 'A status card first: payment, what happens now, delivery day, guarantee. The dashed lines mark where the real payment status will go. The page is shorter than today.',
  'cart-empty': 'A gift photo and the two ways to start.', account: 'Same page; an eye to show the password.',
  editor: 'Layout untouched; green button and ivory background.', 'editor-text': 'Layout untouched.',
} };

const ALL = ['a', 'b', 'c'];
exports.best = { j1: [ALL, ALL, 'c'], j2: [null, ALL, ALL], j3: [ALL, ALL, ALL] };
exports.j1 = { c: { v: 'c', vals: ['4', '0 to 1.1 screens', '4'], note: 'The Christmas tile is on the first screen; then the mug chip, the design, add.' } };
exports.j2 = { c: { v: 'c', vals: ['2', 'none', 'Yes'], note: '"T-shirts" sits in the header on every page; the start button waits in the bar.' } };
exports.j3 = { c: { v: 'c', vals: ['6', 'Yes', 'First screen'], note: 'The bar also says what is still missing. The order page gets shorter (2.8 screens against 3.0).' } };

exports.build = {
  cols: ['Option', 'Overall', 'Styling only, no change in behaviour', 'Needs new page code', 'Needs the main chat or new data', 'Stages'],
  rows: [
    { v: 'a', cells: ['A · Warm workshop', 'Medium, the smallest', 'About half of it: colours, type, buttons, fields, cards, the account page, the fixed bar on a ready design', 'Home order and section tiles, the facts and bar on product pages, the design filters, checkout regrouping, the order status card', 'About 45 new or changed wordings; one number from the server for the season line', '6'] },
    { v: 'b', cells: ['B · Crop marks', 'Medium to large', 'The look itself: paper white, black buttons, crop marks, type', 'A new phone header and bottom bar with a sections sheet, the home map, product bar, picture chips, numbered checkout, status card', 'New wordings; icons inside texts; one number for the season strip; five font families to load', '8'] },
    { v: 'c', cells: ['C · Gift studio', 'Medium to large', 'The look: ivory, green buttons, rounded shapes, type', 'Occasion tiles and "who is it for?", header chips and sections sheet, product bar, checkout in two blocks, status card', 'A new headline and wordings; a small summary per occasion (count, lowest price) and one picture per occasion', '7'] },
  ],
};

// ---------- from the judge ----------
// one plain line under each thing judged (what the question was)
exports.scoreAsk = {
  1: 'Does each first screen say what this is, what it costs and what to do?',
  2: 'Taps, scrolling and dead ends on the three trips above.',
  3: 'Does a first-time customer feel safe paying before delivery?',
  4: 'Finished, consistent, memorable, and at home with your logo.',
  5: 'Readable text, thumb-size buttons, English and computer too.',
  6: 'Higher means cheaper and safer to build. Today scores 10 by definition.',
  7: 'T-shirts and mugs, but also wedding cards, kids, business print, other seasons.',
};

const t = J.totals; const one = (x) => (Math.round(x * 10) / 10).toFixed(1);
exports.lede = 'Four specialists went through every page on a phone. Three designers then rebuilt the real shop pages, each in a different direction, and an independent judge scored the three against today\'s site. Nothing here is live: these are mock-ups for you to choose from.';

exports.verdict = {
  headline: '<strong>The judge picks option B, Crop marks: ' + one(t.b) + ' out of 100, against ' + one(t.c) + ' for C, ' + one(t.a) + ' for A and ' + one(t.before) + ' for the site as it is today.</strong> All three options beat today by a wide margin, so the choice is about character, cost and risk.',
  points: [
    '<b>Why B.</b> It is the only one that puts real products with prices, a search box and a way to browse on the first phone screen. Its look comes straight from your logo. Its order page tells the customer everything that happens next.',
    '<b>What B costs.</b> It is the biggest build of the three (a new phone header with a bar at the bottom, more fonts), and one gap must be closed first: on a phone, a product page has no way back to the sections except the logo, search or Back.',
    '<b>If you want the safest and cheapest: A.</b> It keeps today\'s structure and colours, and about half of it is styling only.',
    '<b>If you want to be known for gifts: C.</b> It scored best for paying in advance and for ease of use, but it replaces your headline and puts business print one tap away.',
    '<b>The judge\'s best mix.</b> B, plus the checkout bar from C that says what is still missing, the three guarantee points above the pay button (A and C have them), the delivery cost beside the price on a ready design (A), and C\'s "what\'s the occasion?" row on the home page, drawn in B\'s style.',
    '<b>In every option</b> a Christmas mug goes from 6 taps to 4 and a T-shirt no longer jumps five screens. Checkout stays at about 7 taps: it gets clearer, not shorter.',
    '<b>My own view</b> matches the judge: B with that mix, built in stages, the look first. A is the fallback if you would rather keep the orange buttons and the menu row.',
  ],
};

exports.judgeNotes = [
  '<b>How sure.</b> ' + esc(J.confidence),
  '<b>Page by page.</b> The judge found B best on the home page, product pages, ready designs, the order page and navigation; A best on a single ready design; C best on cart and checkout and on the account page. The screens above are tagged accordingly.',
  '<b>Your rules.</b> B and C break none. A has two small slips, each a quick fix: it hides "order again" on the page right after ordering, and its language button looks 36 px tall (its tap area is still 44 px, as on today\'s site). No option uses cash on delivery, invents facts, touches the logo or brings back anything you refused. No page in any set scrolls sideways or shows an error.',
  '<b>What to fix in B before building it.</b> ' + J.fixBeforeBuild.map(esc).join(' '),
  '<b>Unfinished on purpose.</b> A and C show a dashed line where the real payment step and payment status will go; B shows the amount and no status. None of them may go live with "pay" on the button until payment really works.',
];

exports.decisions = [
  ['Which option?', 'B (the judge\'s pick, with the mix above), A (the safest and cheapest) or C (gift first). You can also mix by name, for example "B but keep the orange buttons", and I will redraw it before anything is built.'],
  ['How will customers pay in advance?', 'Every page says "pay by card, Vodafone Cash or InstaPay", but nothing on the site takes a payment today, and no design can settle that. Which do you want at launch: (a) paying on the site through a payment company, (b) the customer transfers and you confirm by hand, or (c) both? The main chat builds it; I design the screens to match.'],
  ['If B: black buttons and a bar at the bottom of the phone?', 'B retires the orange-red for black buttons with pink only as marks, and replaces the row of menu buttons you accepted on 26 Nov with a short header and a bottom bar. Yes to both, or keep one of today\'s?'],
  ['"How it works" moves lower on the home page.', 'All three options show products first and put "how it works" and the four points under them, shorter on phones. You approved their place under the banner on 26 and 27 Nov. OK to move? If not, products start about half a screen lower.'],
  ['Start with the look only?', 'Stage 1 would be styling alone: colours, type, buttons, fields. No change in how anything works, low risk, and the site already looks like the pictures. The other stages follow one page at a time, each with before and after pictures for you first.'],
  ['Done: the editor faults and the search fault are with the main chat.', 'You said yes on 28 Nov. Sent as five reports: a blank piece can reach the cart with one tap; a second template lands on top of the first; words on a mug are edited tiny; the kids\' T-shirt is drawn at half size; and search does not lead to ready designs.'],
];
exports._helpers = { SHORT, FULL, esc };
