/*
 * Dashboard Lot C (dc-), #340: the sample numbers only this lot's frames need (window.DC_DATA; `require` in Node).
 * Mock only. Everything about the two orders, their passes and the makers' prices a pass is finish-data.js's and is READ from
 * it (D_SHARED.work): nothing of it is typed here again. What is here is what that file does not carry:
 *   - Al Nour's finish price LIST as Finance typed it (its lines, the extra days, the any-colour line), and the groups' counts;
 *   - the seller of the black card (a «مورد»), the card's stock numbers and its price a card;
 *   - the dates and the remade trips of the cost frames.
 * SAMPLES: every price, pack, count, day and date here is a sample (said beside the frame, never drawn inside a screen).
 * All names are made up (no real company is meant).
 */
(function (root) {
  'use strict';
  const DC = {
    // ---------- (d) Al Nour's finish prices ----------
    // The groups (product × pack) that have prices, in the order of the chips. `n`: how many lines the group has.
    // The packs are finish-data.js's own (letterhead 1,000 / 2,000 / 5,000; folders 1,000 / 2,000): no pack is invented here.
    groups: [
      { design: 'letterhead', pack: 1000, n: 4 },
      { design: 'letterhead', pack: 2000, n: 4 },
      { design: 'letterhead', pack: 5000, n: 6, on: true },
      { design: 'folder', pack: 1000, n: 3 },
      { design: 'folder', pack: 2000, n: 3 }
    ],
    // The chosen group's lines, in the order of work; a foil's colours in the order of names.md. `colour`: a colour id,
    // 'any' for the any-colour line, null for the two glosses. `days`: the maker's own extra working days (optional).
    // The amounts of the lines item A uses are finish-data.js's makerPrice (checked by dc-shoot.js against D_SHARED.work):
    // flat gloss 1,500 · 3D raised gloss 2,300 · raised foil 2,900 (gold and silver both, from the any-colour line).
    // There is NO line for hot foil, holographic: that is the pass with no price in d42 (the spec's own example, 4.2).
    list: [
      { finish: 'spotuv', colour: null, price: 1500, days: null },
      { finish: 'raisedgloss', colour: null, price: 2300, days: null },
      { finish: 'raisedfoil', colour: 'any', price: 2900, days: 2 },
      { finish: 'raisedfoil', colour: 'glitter', price: 3400, days: 2 },
      { finish: 'hotfoil', colour: 'gold', price: 2100, days: null },
      { finish: 'hotfoil', colour: 'silver', price: 2100, days: null }
    ],
    // the pass of item A with no line in the list (not sent yet: «من غير سعر: حدده»); once sent and billed it was set at
    // finish-data.js's makerPrice (2,100)
    noPrice: ['hotfoil-holo'],
    // the line the form adds in d35 (hot foil, holographic: the missing one) and the line d36 tries to add again
    form: { finish: 'hotfoil', colour: 'holo', price: '2100', days: '' },
    formDup: { finish: 'hotfoil', colour: 'gold', price: '2100', days: '' },

    // ---------- (e) the costs ----------
    // item B's black card as the blank part of the cost: 1,000 cards at the seller's price a card
    blankCost: 1500,
    // the day each job went (the maker's jobs list)
    sentA: '2026-12-01', sentB: '2026-11-30', redoA: '2026-12-04',
    // the second trip of item A in d44 / d57, remade at our cost (Management chose «علينا إحنا»): charged again, whole
    redoUs: true,

    // ---------- (f) the warehouse ----------
    seller: { name: ['Al Waha Paper & Board Store', 'مخزن الواحة للورق والكرتون'] },
    card: { name: ['Black folder card', 'كارت أسود للفولدرات'], shelfQty: 400, lowAt: 500, need: 1000, sellerPrice: 1.5, shelf: 'C2' }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = DC;
  root.DC_DATA = DC;
})(typeof window !== 'undefined' ? window : globalThis);
