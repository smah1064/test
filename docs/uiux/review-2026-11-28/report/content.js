// The owner's page: all words live here. Run: node content.js  (writes content.json, then run build.js)
// The judge's numbers come from ../judge/verdict.json; everything else is the lead's own text, checked against
// the audits, the designers' write-ups and the pictures.
const fs = require('fs'); const path = require('path');
const J = JSON.parse(fs.readFileSync(process.env.VERDICT || path.join(__dirname, '..', 'judge', 'verdict.json'), 'utf8'));
const X = require('./extra.js');           // what depends on the third option and on the judge (written last)

const order = ['before', 'a', 'b', 'c'];

const variants = [
  { id: 'before', short: '', name: 'Today', ar: '' },
  { id: 'a', short: 'A', name: 'Warm workshop', ar: 'ورشة دافية', colors: ['#FAF7F2', '#1D1B19', '#CA3D1A', '#EC008C'],
    idea: 'The shop you know, tidied up. Warm paper instead of blue-grey, one button, one card, one field style everywhere, and the main action always under the thumb. The orange-red stays as the action colour; the logo\'s pink is a small mark.',
    facts: [['Feels', 'Familiar, warm, safe'], ['Biggest change', 'Order and clarity, not the look'], ['Build', X.effort.a], ['Risk', 'Lowest: about half is styling only']] },
  { id: 'b', short: 'B', name: 'Crop marks', ar: 'علامات القص', colors: ['#FAFAF7', '#231F20', '#EC008C', '#FFD400'],
    idea: 'A print shop with attitude. Black buttons on paper white, and the pink corner marks from your logo used as the one signature: round the main photo and round whatever is selected. A bar at the bottom of the phone carries the sections.',
    facts: [['Feels', 'Bold, graphic, young'], ['Biggest change', 'The logo leads; orange is retired'], ['Build', X.effort.b], ['Risk', 'Highest: new navigation, test on real phones']] },
  { id: 'c', short: 'C', name: 'Gift studio', ar: 'هدية معمولة مخصوص', colors: ['#F7F2EA', '#2B2330', '#1F4D43', '#FBE9F1'],
    idea: X.idea.c,
    facts: [['Feels', 'Soft, premium, gift-first'], ['Biggest change', X.change.c], ['Build', X.effort.c], ['Risk', X.risk.c]] },
];

const pages = [
  { id: 'home', name: 'Home', about: 'The home page. On a phone, what matters is how soon products, prices and a way to browse appear.', profiles: ['m360.ar', 'm360.en', 'desk.ar'] },
  { id: 'product-mug', name: 'Product (mug)', about: 'A product page. The first screen should show the name, the price and what to do; the ready designs for this product follow.', profiles: ['m360.ar', 'm360.en', 'desk.ar'] },
  { id: 'product-tshirt', name: 'Product (T-shirt)', about: 'A product with colours, sizes that cost extra, a size guide and embroidery.' },
  { id: 'designs', name: 'Ready designs', about: 'All 607 ready designs: how easy is it to narrow them by product and by theme?' },
  { id: 'design', name: 'One ready design', about: 'One ready design on a mug: price and "add to cart" should be on screen when she arrives.' },
  { id: 'checkout', name: 'Cart and checkout', about: 'Two items in the cart, the delivery form filled in, launch payment wording (pay in advance). The whole page from top to bottom.', profiles: ['m360.ar', 'm360.en', 'desk.ar'] },
  { id: 'order', name: 'Order placed', about: 'The page a customer lands on after ordering, and comes back to for tracking.' },
  { id: 'cart-empty', name: 'Empty cart', about: 'The cart with nothing in it.' },
  { id: 'account', name: 'Account', about: 'Sign in or create an account.' },
  { id: 'editor', name: 'Editor', about: 'The design editor was redesigned this month, so no option changes its layout: only colours and button shapes carry over.' },
  { id: 'editor-text', name: 'Editor (text)', about: 'The editor with a line of text selected. Layout unchanged in every option.' },
];

const pageNotes = {
  before: {
    home: 'First product is 2.3 screens down, first price 2.8. The only way to browse by section is 5.4 screens down.',
    'product-mug': 'Price and the buttons to start are below the first screen. Nothing stays with her on a page about 8 screens long.',
    'product-tshirt': 'Size extras, the second side (+100) and shipping are not shown where she chooses.',
    designs: 'Product is chosen from a 101-line list; 32 themes sit in one swipe row of small chips.',
    design: 'The "add to cart" button is about half a screen below where she lands.',
    checkout: 'The payment box reads like a warning, there is nothing to choose, and the button shows no amount. The total disappears while she fills the form.',
    order: 'The first screen says nothing about payment; that line is 2.1 screens down.',
    'cart-empty': 'Works, plain.', account: 'Works; fields are 40 px tall with small text.',
    editor: 'As it is today, with launch wording.', 'editor-text': 'As it is today.',
  },
  a: {
    home: 'A season line, then the banner with two price shortcuts, the first product row and twelve section tiles. "How it works" stays, lower, and opens on a tap.',
    'product-mug': 'Name and price above the photo; shipping, how to pay and the guarantee beside the price; a bar with "design it yourself" and "ready designs (106)" stays on screen.',
    'product-tshirt': 'Sizes show what each adds; the size guide is a proper link; embroidery is one of the ways to start.',
    designs: 'Product is a row of picture chips; all 32 themes open as a sheet with counts.',
    design: 'Price, shipping and "add to cart" stay fixed at the bottom from the moment she arrives.',
    checkout: 'Lighter cart items, a total bar that stays through the form, the three ways to pay as cards, the guarantee in three points, and the amount on the button.',
    order: 'One status card first: payment, what happens next, delivery day, guarantee. The dashed note marks where the real payment status will go once you decide how money is collected.',
    'cart-empty': 'Same page, new style.', account: 'Same page, larger fields.',
    editor: 'Layout untouched; warm background only.', 'editor-text': 'Layout untouched.',
  },
  b: {
    home: 'A yellow season strip, a compact banner, and the first three products with prices on the first screen. A bottom bar carries Home, Sections, Ready designs and Account. Eleven photo tiles map the shop.',
    'product-mug': 'Photo in pink crop marks, then name, price, shipping, how to pay and the guarantee. The two ways to start stay in a bar at the bottom.',
    'product-tshirt': 'Sizes with what each adds, the size guide link, shipping and payment in one ruled list.',
    designs: 'Product is a row of picture chips; "all themes (32)" opens the full list. The header is one 60 px row instead of 111.',
    design: 'Price and "add to cart" fixed at the bottom; the 29-product strip folds to one line with "change product".',
    checkout: 'Three numbered steps: delivery details, delivery speed, pay in advance. The chosen card wears the crop marks. The amount is on the button and the total bar stays.',
    order: 'A status card in crop marks: payment, now, delivery day, guarantee, all on the first screen.',
    'cart-empty': 'Same page in crop marks.', account: 'Same page, one field and button style.',
    editor: 'Layout untouched; black button and paper background.', 'editor-text': 'Layout untouched.',
  },
  c: X.pageNotes.c,
};

const journeys = [
  { title: '1. A mug with a ready Christmas design, into the cart', about: 'From the home page, on a phone in Arabic. Today she goes through a 101-line product list and a swipe row of 32 themes.',
    cols: ['Taps', 'Scrolling', 'Decisions'], best: X.best.j1,
    rows: [
      { v: 'before', vals: ['6', 'about 1.8 screens', '6'], note: 'The "add to cart" button is half a screen below where she lands.' },
      { v: 'a', vals: ['4', '0 to 1.1 screens', '5'], note: 'Season line, mug chip, the design, add. The button is on screen when she arrives.' },
      { v: 'b', vals: ['4', '0 to 1.1 screens', '5'], note: 'Season strip, mug picture, the design, add. Out of season it is 5 taps.' },
      X.j1.c,
    ] },
  { title: '2. My own T-shirt, until the editor opens', about: 'From the home page. Today it is quick, but the page jumps 5.3 screens by itself and she lands in an empty editor without having seen sizes or what they cost.',
    cols: ['Taps', 'Scrolling', 'Sees price and sizes first'], best: X.best.j2,
    rows: [
      { v: 'before', vals: ['2', 'a jump of 5.3 screens', 'No'], note: 'Straight into an empty editor.' },
      { v: 'a', vals: ['2', 'none', 'Yes'], note: 'Through the product page: price, size extras, size guide. The old shortcut on the card still works.' },
      { v: 'b', vals: ['2', 'none', 'Yes'], note: 'The T-shirt is on the first screen of the home page; the start button waits in the bottom bar.' },
      X.j2.c,
    ] },
  { title: '3. From the cart to "order placed, and I know what happens next"', about: 'With launch wording (pay in advance). No option makes this shorter in taps (about 7): the gain is knowing the amount, the next step, and what happened after pressing the button.',
    cols: ['Fields shown', 'Total stays on screen', 'Payment on the order page'], best: X.best.j3,
    rows: [
      { v: 'before', vals: ['7', 'No', '2.1 screens down'], note: 'The form runs for 1.6 screens with no total and no button in sight.' },
      { v: 'a', vals: ['6', 'Yes', 'First screen'], note: 'The delivery note folds behind a link. The step to pay is slightly longer because it now holds a choice.' },
      { v: 'b', vals: ['6', 'Yes', 'First screen'], note: 'Three numbered steps; the order page is 0.3 screen longer overall, with its answers at the top.' },
      X.j3.c,
    ] },
];

const findings = [
  { title: 'Finding and choosing', count: '19 findings · home, search, product pages, ready designs', items: [
    ['Search does not lead to ready designs.', 'Typing «كريسماس» at the top lists five blank products and never mentions the 36 ready Christmas designs. It shows five results at most. (Until the evening of 28 Nov it said "nothing found"; the main chat has improved that part.)', 'high'],
    ['Products and prices come late.', 'On a phone the first product is 2.3 screens down the home page and the first price 2.8.', 'high'],
    ['No way to browse by section.', '119 products, and the only section filter is 5.4 screens down the home page.', 'high'],
    ['Product pages give nothing to act on at first.', 'Price and the start buttons are below the first screen, the page is about 8 screens long, and no button stays with her.', 'high'],
    ['Extra costs appear late.', 'Shipping (75, free from 1,500), the second side (+100) and bigger sizes are not shown where she chooses.', 'medium'],
    ['32 themes in one swipe row.', 'The chips are 37 px tall and most themes are off screen.', 'medium'],
    ['"Most ordered" is a fixed list.', 'It reads as a fact before the first sale. Your call; no option changes it.', 'low'],
  ] },
  { title: 'Designing in the editor', count: '26 findings · the layout stays, these are faults to fix', items: [
    ['One tap can put a blank T-shirt in the cart.', 'When something is wrong with the print, the editor asks in a plain browser box; pressing OK adds it anyway.', 'high'],
    ['A second template lands on top of the first.', 'Trying another template stacks it over the one already there.', 'high'],
    ['After a template, everything is selected as one block.', 'She cannot tap a single line to change it without first tapping away.', 'medium'],
    ['On a mug, words are edited about 10 px tall.', 'Too small to read while typing on a phone.', 'medium'],
    ['The kids\' T-shirt is drawn at half size.', 'The product looks tiny in the editor.', 'medium'],
    ['Photo prints and kids\' books hide the next step.', 'Picked photos appear 1.3 screens below; the book\'s "add to cart" is 2.8 screens lower.', 'medium'],
    ['With launch wording the bottom bar grows.', 'The guarantee line makes it 105 px tall and the start prompt loses words.', 'medium'],
  ] },
  { title: 'Buying', count: '16 findings · cart, checkout, order page, with launch wording', items: [
    ['The pages say "pay in advance" but nothing collects the payment.', 'After ordering, the page says printing starts soon while the invoice says not paid. This is a decision, not a design fault: see decision 2.', 'high'],
    ['The order page\'s first screen says nothing about payment.', 'That line is 2.1 screens down.', 'high'],
    ['The payment box looks like an error.', 'There is nothing to choose and the button does not show the amount.', 'high'],
    ['Mistakes show only after pressing the button.', 'Then the page jumps 1.6 screens, and the two ticks are asked for one at a time.', 'medium'],
    ['The total disappears while she fills the form.', 'For 1.6 screens there is no total and no button in sight.', 'medium'],
    ['The guarantee is one thin line.', 'It is the main reason to trust paying first and it is easy to miss.', 'medium'],
    ['Good news: no cash-on-delivery wording is left at launch.', 'With the launch switch on, every page says pay in advance.', 'low'],
  ] },
  { title: 'Look and feel', count: '15 findings · measured across the whole site', items: [
    ['No single style.', '135 colours, 18 corner sizes, 16 shadows and 25 control heights; 6 looks for the main button, 12 for chips, 24 for cards.', 'high'],
    ['Small, bold, grey text.', '41% of all text is 13 px or smaller, 70% is bold, and the grey used for notes is too pale to read comfortably.', 'high'],
    ['The logo\'s pink appears nowhere else.', 'And the orange-red of the buttons sits close to the red used for errors.', 'medium'],
    ['Emoji used as icons.', 'The pencil appears 51 times, beside clean line icons elsewhere.', 'medium'],
    ['Fields are 40 px tall with 14 px text.', 'Hard to tap and read on a phone; iPhones zoom in on them.', 'medium'],
  ] },
];

const notes = [
  'Every picture is the <b>real shop page</b>, opened in a browser on a 360 px phone (or a 1366 px computer), with a designer\'s styling laid over it. Nothing is drawn by hand and nothing is live: the site has not changed.',
  'All four sets use the <b>launch wording</b> (pay in advance by card, Vodafone Cash or InstaPay; the guarantee on), so the comparison is like for like.',
  '<b>"Today"</b> already includes the two ready designs per row on product pages that you approved; it is waiting for the main chat to put it live.',
  'What the options <b>pretend</b>: choosing a way to pay is not saved, and the pay button still places the order as today. No option invents how the money is collected. Search across ready designs is shown as a link, not built. Some rearranging is done by a script and would be built properly.',
  'The <b>editor keeps its layout</b> in every option. The faults the review found there are separate fixes for the main chat.',
  'In whole-page pictures a bar fixed to the bottom of the screen is drawn once, near the top of the picture. A few ready designs far down long lists may show an empty box where the picture had not finished loading.',
  'Things you have already said no to (WhatsApp help on the order page, one button per product card, starter designs, a fuller footer) are not in any option.',
];

// ---------- judge ----------
const round = (x) => Math.round(x * 10) / 10;
const scores = {
  intro: 'One independent judge looked at every picture of today\'s site and the three options, checked the designers\' claims against the measurements, and scored each from 0 to 10. Weights add up to 100.',
  cols: order,
  rows: J.scores.map((r) => ({ name: r.name, why: X.scoreAsk[r.id] || '', weight: String(r.weight), vals: order.map((k) => r.vals[k]) })),
  evidence: J.scores.map((r) => ({ name: r.name, items: order.map((k) => [k === 'before' ? 'Today' : 'Option ' + k.toUpperCase(), r.why[k]]) })),
  total: order.map((k) => round(J.totals[k])),
  notes: X.judgeNotes,
};

// where the judge found each page best: his page names -> the scenes in the viewer
const SCENES = { home: ['home'], product: ['product-mug', 'product-tshirt'], 'ready designs': ['designs'], 'one design': ['design'], 'cart and checkout': ['checkout'], order: ['order'], account: ['account'] };
const pageWinners = {};
for (const p of J.pages || []) { const k = Object.keys(SCENES).find((n) => String(p.page).toLowerCase().trim() === n) || Object.keys(SCENES).find((n) => String(p.page).toLowerCase().includes(n)); if (k && p.winner !== 'before') for (const sc of SCENES[k]) pageWinners[sc] = p.winner; }

const content = {
  lede: X.lede, pick: J.pick, variants, pageWinners,
  verdict: X.verdict, pages, pageNotes, journeys, scores,
  build: X.build,
  findingsIntro: 'Four specialists went through the whole site on a 360 px phone in Arabic, then in English and on a computer: 76 findings in all. The most important are below. What already works and stays in every option: the 119 matching product photos, the line icons, the order tracking page, and the care taken with Arabic.',
  findings, decisions: X.decisions, notes,
};
fs.writeFileSync(path.join(__dirname, 'content.json'), JSON.stringify(content, null, 1));
console.log('content.json written; pick', J.pick, 'totals', scores.total.join(' / '));
