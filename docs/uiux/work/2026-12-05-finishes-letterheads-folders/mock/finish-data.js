/*
 * #340, finishes on letterheads and folders: the ONE file of sample data for every picture (window.FINISH_DATA).
 * Mock only. Owner: the customer's side, Lot A (prefix fa-). Every other lot and the dashboard link it; nobody copies an
 * order, a price or a name into a page. Ask Lot A for a change (chief of staff's rulings 4 and 5).
 *
 * Sources: names.md (names, the thirteen passes), ux-spec-customer.md section 9 (the two designs, order #1042),
 * ux-spec-dashboard.md section 2 (order #1047, the makers, the makers' prices, coverage).
 *
 * SAMPLES: every price, every pack of 1,000 and more, every coverage figure and every maker's price here is a sample until a
 * printer quotes (`sample: true`). The sheet's text says so beside the picture; it is never drawn as a label inside a screen.
 * All names are made up (no real company is meant; change one if it turns out to be real). No customer's data, no real brand.
 *
 * Every text is [English, Arabic]. Use FINISH_DATA.t(pair, lang), .money(n, lang), .plus(n, lang), .passName(id, lang).
 * The interface sentences (finish.*, foil.*, black.* keys) are in finish-words.js, made from the spec by fa-words-build.js.
 */
(function (root) {
  'use strict';
  const L = (lang) => (lang === 'en' ? 0 : 1);
  const t = (pair, lang) => (Array.isArray(pair) ? pair[L(lang)] : pair);
  /** A number in the page's digits with separators: 1500 -> “1,500” / «١٬٥٠٠» (as POD.num). */
  const num = (n, lang) => new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'ar-EG').format(n);
  /** Money as the site writes it: “EGP 1,500” / «١٬٥٠٠ ج.م.» (as POD.money). One unbroken run: set it in a nowrap element. */
  const money = (n, lang) => (lang === 'en' ? 'EGP ' + num(n, lang) : num(n, lang) + ' ج.م.');
  /** What a finish adds: “+EGP 1,100” / «+١٬١٠٠ ج.م.». */
  const plus = (n, lang) => '+' + money(n, lang);
  /** The four counted forms (one, two, 3 to 10, 11 and more) of a pair of key stems. */
  const counted = (forms, n, lang) => t(n === 1 ? forms.one : n === 2 ? forms.two : n <= 10 ? forms.few : forms.many, lang).replace('{n}', num(n, lang));

  // ---------- names (names.md, sections 1 to 5) ----------
  const finishes = {
    plain: { name: ['Plain', 'عادي'], help: ['Printed only, no finish.', 'طباعة بس، من غير تشطيب.'] },
    spotuv: { name: ['Flat gloss', 'لمعة مسطّحة'], short: ['Flat gloss', 'لمعة مسطّحة'], sub: ['Spot UV', 'سبوت يو في'], help: ['A clear flat shine on the parts you choose.', 'لمعة شفافة مسطّحة على الأجزاء اللي تختارها.'] },
    raisedgloss: { name: ['3D raised gloss', 'لمعة بارزة 3D'], short: ['Raised gloss', 'لمعة بارزة'], sub: ['Raised spot UV', 'سبوت يو في بارز'], help: ['A clear raised shine you can feel.', 'لمعة شفافة بارزة بتحسّها بإيدك.'] },
    raisedfoil: { name: ['Raised foil', 'فويل بارز'], short: ['Raised foil', 'فويل بارز'], sub: ['3D foil', 'فويل 3D'], help: ['Raised shiny metal in the colour you pick; you can feel it.', 'معدن لامع بارز باللون اللي تختاره، بتحسّه بإيدك.'] },
    hotfoil: { name: ['Hot foil', 'بصمة فويل'], short: ['Hot foil', 'بصمة فويل'], sub: ['Foil stamping', 'هوت فويل'], help: ['Flat shiny metal pressed into the paper, in the colour you pick.', 'معدن لامع مسطّح مبصوم على الورق، باللون اللي تختاره.'] }
  };
  const finishOrder = ['spotuv', 'raisedgloss', 'raisedfoil', 'hotfoil'];
  const colours = {
    gold: ['Gold', 'ذهبي'], silver: ['Silver', 'فضي'], rosegold: ['Rose gold', 'روز جولد'],
    holo: ['Holographic', 'هولوجرام'], glitter: ['Glitter', 'جليتر'], white: ['White', 'أبيض']
  };
  const foilColours = { raisedfoil: ['gold', 'silver', 'rosegold', 'holo', 'glitter'], hotfoil: ['gold', 'silver', 'rosegold', 'holo', 'glitter', 'white'] };
  // The thirteen passes in the names file's order (the list never jumps).
  const passes = ['spotuv', 'raisedgloss'];
  ['raisedfoil', 'hotfoil'].forEach((f) => foilColours[f].forEach((c) => passes.push(f + '-' + c)));
  /** A pass's full name: “Raised foil, gold” / «فويل بارز ذهبي» (names.md section 3: the same words everywhere). */
  function passName(id, lang) {
    const [f, c] = String(id).split('-');
    if (!finishes[f]) return '';
    if (!c) return t(finishes[f].name, lang);
    return lang === 'en' ? finishes[f].name[0] + ', ' + colours[c][0].toLowerCase() : finishes[f].name[1] + ' ' + colours[c][1];
  }
  const papers = {
    white: { name: ['White', 'أبيض'], hex: '#ffffff', draw: 'white' },
    cream: { name: ['Cream', 'كريمي'], hex: '#efe6d2', draw: 'cream' },
    matte: { name: ['Matte white', 'أبيض مطفي'], hex: '#ffffff', draw: 'white' },
    gloss: { name: ['Glossy white', 'أبيض لامع'], hex: '#ffffff', draw: 'white' },
    kraft: { name: ['Kraft', 'كرافت'], hex: '#c8a77a', draw: 'kraft' },
    black: { name: ['Black card', 'كارت أسود'], hex: '#1d1d1d', draw: 'black', blank: ['Blank: black folder card', 'خامة سادة: كارت أسود للفولدرات'] }
  };
  const counts = {
    finish: { one: ['1 finish', 'تشطيب واحد'], two: ['2 finishes', 'تشطيبين'], few: ['{n} finishes', '{n} تشطيبات'], many: ['{n} finishes', '{n} تشطيب'] },
    parts: { one: ['1 part', 'جزء واحد'], two: ['2 parts', 'جزئين'], few: ['{n} parts', '{n} أجزاء'], many: ['{n} parts', '{n} جزء'] }
  };

  // ---------- the letterhead (ux-spec-customer 9.1) ----------
  const letterhead = {
    id: 'letterhead', product: ['Letterhead Paper', 'ورق مراسلات (ليترهيد)'],
    company: ['Rawafed Engineering Consultants', 'روافد للاستشارات الهندسية'], companyShort: ['Rawafed', 'روافد'],
    size: { wMm: 210, hMm: 297 }, ink: '#1f2a44', grey: '#5b6170', paleBlue: '#dbe7f5', paper: 'white', unit: ['sheets', 'ورقة'],
    side: ['sheet', 'الورقة'],
    // the parts of the design, top to bottom; `pass` is the finish in the main pictures
    parts: [
      { id: 'logo', kind: 'logo', label: ['Logo', 'اللوجو'], print: 'ink', pass: 'raisedfoil-gold', note: 'three wavy lines in a ring, transparent background' },
      { id: 'name', kind: 'text', label: ['Rawafed Engineering Consultants', 'روافد للاستشارات الهندسية'], pt: 22, print: 'ink', pass: 'raisedgloss' },
      { id: 'tagline', kind: 'text', label: ['Built to last', 'نصمّم اللي يعيش'], pt: 11, print: 'grey', pass: null },
      { id: 'line', kind: 'line', label: ['Line', 'خط'], mm: 1, print: null, pass: 'hotfoil-silver', finishOnly: true },
      { id: 'band', kind: 'band', label: ['Band', 'شريط'], mm: 12, print: 'paleBlue', pass: 'spotuv' },
      { id: 'address', kind: 'text', label: ['12 Al Nahda St, Cairo, 0100 000 0000, rawafed.example', '١٢ شارع النهضة، القاهرة، \u20660100 000 0000\u2069، rawafed.example'], pt: 9, print: 'grey', pass: null, passInCheckFrame: 'hotfoil-silver' },
      { id: 'seal', kind: 'seal', label: ['Approved', 'معتمد'], print: null, pass: null, passInBiggest: 'hotfoil-holo', finishOnly: true, only: 'biggest' }
    ],
    packs: [
      { n: 100, price: 300 }, { n: 250, price: 600 }, { n: 500, price: 850 },
      { n: 1000, price: 1500, sample: true }, { n: 2000, price: 2700, sample: true }, { n: 5000, price: 6000, sample: true }
    ],
    // what one finish (or one foil colour) adds, per pack: SAMPLES
    finishPrices: { 1000: { spotuv: 600, raisedgloss: 900, raisedfoil: 1100, hotfoil: 800 }, 5000: { spotuv: 2200, raisedgloss: 3400, raisedfoil: 4200, hotfoil: 3000 } },
    cases: {
      // the main case: 1,000 sheets, four finishes: 1,500 + 600 + 900 + 1,100 + 800 = 4,900
      main: { qty: 1000, pack: 1500, passes: ['spotuv', 'raisedgloss', 'raisedfoil-gold', 'hotfoil-silver'], finishes: 3400, total: 4900, partsOf: { spotuv: ['band'], raisedgloss: ['name'], 'raisedfoil-gold': ['logo'], 'hotfoil-silver': ['line'] },
        // the order she places them in (journey A) and the total after each step
        steps: [{ total: 1500 }, { pass: 'raisedfoil-gold', part: 'logo', total: 2600 }, { pass: 'raisedgloss', part: 'name', total: 3500 }, { pass: 'hotfoil-silver', part: 'line', total: 4300 }, { pass: 'spotuv', part: 'band', total: 4900 }] },
      // the biggest case: 5,000 sheets, five finishes: 6,000 + 17,000 = 23,000
      biggest: { qty: 5000, pack: 6000, passes: ['spotuv', 'raisedgloss', 'raisedfoil-gold', 'raisedfoil-silver', 'hotfoil-holo'], finishes: 17000, total: 23000, partsOf: { spotuv: ['band'], raisedgloss: ['name'], 'raisedfoil-gold': ['logo'], 'raisedfoil-silver': ['line'], 'hotfoil-holo': ['seal'] } },
      under: { qty: 500, pack: 850, goTo: 1000, goPrice: 1500 }
    },
    // meter samples (percent of the sheet); warning 30, stop 50 for every finish: placeholders, the printer's numbers
    meter: { warnPct: 30, stopPct: 50, main: { raisedgloss: 4 }, warnFrame: { spotuv: 34 }, band: { spotuv: 4 } } // (band: the letterhead's band is 4% of the sheet in every frame, whatever its place; the other rows are counted from the drawing in each frame, never typed)
  };

  // ---------- the folder (ux-spec-customer 9.2) ----------
  const folder = {
    id: 'folders', product: ['Presentation Folders', 'فولدرات شركات'],
    company: ['Bayt Al Yasmin Developments', 'بيت الياسمين للتطوير العقاري'], companyShort: ['Bayt Al Yasmin', 'بيت الياسمين'],
    size: { wMm: 440, hMm: 310, panelMm: 220 }, ink: '#1f5c4a', grey: '#5b6170', paleGreen: '#dcefe6', gold: '#b8860b', unit: ['folders', 'فولدر'],
    side: ['outside', 'الفولدر من بره'], panels: { front: ['front', 'وش الفولدر'], back: ['back', 'ضهر الفولدر'] },
    // an Arabic folder opens the other way: its front is the LEFT half of the piece laid flat
    parts: [
      { id: 'logo', kind: 'logo', panel: 'front', label: ['Logo', 'اللوجو'], onWhite: 'ink + gold print', onBlack: 'hotfoil-gold', note: 'a jasmine flower of five petals, transparent background' },
      { id: 'name', kind: 'text', panel: 'front', label: ['Bayt Al Yasmin Developments', 'بيت الياسمين للتطوير العقاري'], pt: 30, onWhite: 'ink', onBlack: 'hotfoil-gold' },
      { id: 'tagline', kind: 'text', panel: 'front', label: ['Homes to live in', 'بيوت تتعاش'], pt: 14, onWhite: 'grey', onBlack: 'hotfoil-white' },
      { id: 'photo', kind: 'photo', panel: 'front', label: ['Photo', 'صورة'], onWhite: 'photo', onBlack: 'hidden' },
      { id: 'band', kind: 'band', panel: 'both', label: ['Band', 'شريط'], onWhite: 'paleGreen, a gradient', onBlack: 'raisedgloss' },
      { id: 'address', kind: 'text', panel: 'back', label: ['45 Al Zohour St, Giza, 0100 000 0000, baytalyasmin.example', '٤٥ شارع الزهور، الجيزة، \u20660100 000 0000\u2069، baytalyasmin.example'], pt: 11, onWhite: 'grey', onBlack: 'hotfoil-gold' },
      { id: 'logoSmall', kind: 'logo', panel: 'back', label: ['Small logo', 'لوجو صغير'], onWhite: 'ink', onBlack: 'hotfoil-gold' }
    ],
    packs: [
      { n: 25, price: 750 }, { n: 50, price: 1200 }, { n: 100, price: 1950 }, { n: 250, price: 3950 },
      { n: 1000, price: 12000, sample: true }, { n: 2000, price: 22000, sample: true }
    ],
    blackCard: { per1000: 2000, sample: true },
    finishPrices: { 1000: { spotuv: 1800, raisedgloss: 2600, raisedfoil: 3200, hotfoil: 2400 } },
    cases: {
      // the black folder, 1,000: 12,000 + 2,000 + 2,400 + 2,400 + 2,600 = 21,400
      black: { qty: 1000, paper: 'black', pack: 12000, paperPrice: 2000, passes: ['raisedgloss', 'hotfoil-gold', 'hotfoil-white'], finishes: 7400, total: 21400, partsOf: { raisedgloss: ['band'], 'hotfoil-gold': ['logo', 'name', 'address', 'logoSmall'], 'hotfoil-white': ['tagline'] }, lamination: 'matte, included' },
      // right after the move (gold only): 12,000 + 2,000 + 2,400 = 16,400
      moved: { qty: 1000, paper: 'black', pack: 12000, paperPrice: 2000, passes: ['hotfoil-gold'], total: 16400, move: { become: 6, to: 'hotfoil-gold', kept: 0, photosHidden: 1, solid: true } },
      under: { qty: 250, pack: 3950, goTo: 1000, goPrice: 12000 },
      // journey E (English, 1366): matte white, 1,000: 12,000 + 3,200 + 1,800 = 17,000
      white: { qty: 1000, paper: 'matte', pack: 12000, passes: ['spotuv', 'raisedfoil-gold'], total: 17000, partsOf: { 'raisedfoil-gold': ['logo'], spotuv: ['border'] } }
    },
    // the #306 rule drawn as a SAMPLE of the greyed state: these two not with glossy white or kraft; matte lamination set and included
    notWith: { raisedgloss: ['gloss', 'kraft'], raisedfoil: ['gloss', 'kraft'] }
  };

  // ---------- the makers (ux-spec-dashboard section 2): printers and workshops, never "suppliers" ----------
  const makers = {
    alnour: { name: ['Al Nour Press', 'مطبعة النور'], does: ['print', 'spotuv', 'raisedgloss', 'raisedfoil', 'hotfoil'] },
    alsalam: { name: ['Al Salam Finishing Workshop', 'ورشة السلام للتشطيب'], does: ['hotfoil'] }
  };

  // ---------- the orders ----------
  const customer = { name: ['Mona El Sayed', 'منى السيد'] };
  const orders = {
    // Order #1042 (ux-spec-customer 9.3): the letterhead's main case and the black folder. Paid by transfer (InstaPay).
    1042: {
      number: 1042, customer, paid: 'instapay',
      items: [
        { key: 'A', design: 'letterhead', case: 'main', paper: 'white', qty: 1000, pack: 1500, total: 4900,
          lines: [{ pass: 'spotuv', price: 600 }, { pass: 'raisedgloss', price: 900 }, { pass: 'raisedfoil-gold', price: 1100 }, { pass: 'hotfoil-silver', price: 800 }] },
        { key: 'B', design: 'folder', case: 'black', paper: 'black', qty: 1000, pack: 12000, paperPrice: 2000, total: 21400, lamination: 'matte, included',
          lines: [{ pass: 'raisedgloss', price: 2600 }, { pass: 'hotfoil-gold', price: 2400 }, { pass: 'hotfoil-white', price: 2400 }],
          // the dashboard's side of item B (ux-spec-dashboard section 2): order of work, coverage front · back, the maker's price
          work: [
            { n: 1, step: 'lamination', name: ['Matte lamination', 'السلوفان المط'], makerPrice: null, makerNote: 'in the making price' },
            { n: 2, pass: 'raisedgloss', coverage: { front: 9, back: 9 }, makerPrice: 1800, file: '1042-folders-front_02_RAISEDGLOSS.pdf' },
            { n: 3, pass: 'hotfoil-gold', coverage: { front: 5, back: 2 }, makerPrice: 1700, file: '1042-folders-front_03_HOTFOIL-GOLD.pdf' },
            { n: 4, pass: 'hotfoil-white', coverage: { front: 1, back: 0 }, makerPrice: 1700, file: '1042-folders-front_04_HOTFOIL-WHITE.pdf' },
            { n: 5, step: 'cutfold', name: ['Cutting and folding', 'التقطيع والتطبيق'], makerPrice: 6000, makerNote: 'for the making' }
          ],
          blank: { name: ['Black folder card', 'كارت أسود للفولدرات'], need: 1000, onShelfShort: 400 } }
      ],
      itemsTotal: 26300
    },
    // Order #1047 (ux-spec-dashboard section 2): the dashboard's biggest case: the same letterhead again, 5,000 sheets, five finishes.
    // The dashboard's lots send Lot A anything more they need here (file names, dates, a second maker's split); nothing is copied out.
    1047: {
      number: 1047, customer, paid: 'instapay',
      items: [
        { key: 'A', design: 'letterhead', case: 'biggest', paper: 'white', qty: 5000, pack: 6000, total: 23000,
          lines: [{ pass: 'spotuv', price: 2200 }, { pass: 'raisedgloss', price: 3400 }, { pass: 'raisedfoil-gold', price: 4200 }, { pass: 'raisedfoil-silver', price: 4200 }, { pass: 'hotfoil-holo', price: 3000 }],
          work: [
            { n: 1, step: 'print', name: ['Printing', 'الطباعة'], makerPrice: 4500 },
            { n: 2, pass: 'spotuv', part: 'band', coverage: { sheet: 34 }, makerPrice: 1500 },
            { n: 3, pass: 'raisedgloss', part: 'name', coverage: { sheet: 4 }, makerPrice: 2300 },
            { n: 4, pass: 'raisedfoil-gold', part: 'logo', coverage: { sheet: 2 }, makerPrice: 2900 },
            { n: 5, pass: 'raisedfoil-silver', part: 'line', coverage: { sheet: 1 }, makerPrice: 2900 },
            { n: 6, pass: 'hotfoil-holo', part: 'seal', coverage: { sheet: 3 }, makerPrice: 2100 },
            { n: 7, step: 'cut', name: ['Cutting', 'القص'], makerPrice: null, makerNote: 'in the print price' }
          ],
          makerTotal: 16200, accepted: ['pf.finishCover', 'pf.finishText'] }
      ],
      itemsTotal: 23000
    }
  };

  root.FINISH_DATA = {
    isSample: true,
    sampleNote: ['Sample numbers, not a quote: every price and every pack of 1,000 and more is a sample until a printer quotes.', 'أرقام للتوضيح، مش عرض سعر: كل سعر وكل كمية من ١٬٠٠٠ وطالع مثال لحد ما المطبعة / الورشة تسعّر.'],
    min: 1000,
    finishes, finishOrder, colours, foilColours, passes, papers, counts, letterhead, folder, makers, orders, customer,
    t, num, money, plus, passName,
    /** “4 finishes” / «٤ تشطيبات» (finish.count.*). */
    finishCount: (n, lang) => counted(counts.finish, n, lang),
    /** “2 parts” / «جزئين» (finish.parts.*). */
    partsCount: (n, lang) => counted(counts.parts, n, lang),
    /** What a pass adds for a design at a quantity (a foil: per colour), or null when there is no sample price. */
    price(design, qty, passId) {
      const table = (root.FINISH_DATA[design] || {}).finishPrices || {};
      return table[qty] ? table[qty][String(passId).split('-')[0]] : null;
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
