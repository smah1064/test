'use strict';

/**
 * Blanks vs production supplies (owner's rule and answers, 3 Dec 2026, #202): every stock item is one of four kinds,
 * never one word for two, and each kind has its own stock and cost accounts in the books.
 *
 * - blank («خامة سادة»): the piece a product is made on (a blank T-shirt, a blank mug…), counted in pieces, one per
 *   order piece (the only kind a product's recipe takes).
 * - supply («مستلزمات إنتاج»): what is used up making it (thread, paper rolls, DTF film, ink…). Handed to a printer or
 *   workshop, it counts as spent that day, on that house's work; what they give back goes back into stock.
 * - packaging («تغليف») and ready («قطعة جاهزة»): their own kinds.
 *
 * The one table the warehouse, the stock moves and the books all read (no second copy of these numbers anywhere).
 */
const KINDS = ['blank', 'supply', 'packaging', 'ready'];

const WORDS = {
  blank: { en: 'Blank', ar: 'خامة سادة', enPlural: 'Blanks', arPlural: 'خامات سادة' },
  supply: { en: 'Production supply', ar: 'مستلزمات إنتاج', enPlural: 'Production supplies', arPlural: 'مستلزمات إنتاج' },
  packaging: { en: 'Packaging', ar: 'تغليف', enPlural: 'Packaging', arPlural: 'تغليف' },
  ready: { en: 'Ready-made piece', ar: 'قطعة جاهزة', enPlural: 'Ready-made pieces', arPlural: 'قطع جاهزة' },
};

/** Stock (asset) account of each kind: 1300 «المخزون» is their group. */
const STOCK_ACCOUNT = { blank: '1310', supply: '1330', packaging: '1340', ready: '1345' };
/** Cost account when it is used (a ready-made piece sold is booked with the blanks: the piece the customer gets). */
const USED_ACCOUNT = { blank: '5100', supply: '5110', packaging: '5150', ready: '5100' };

const isKind = (k) => KINDS.includes(k);
const stockAccount = (kind) => STOCK_ACCOUNT[kind] || STOCK_ACCOUNT.blank;
const usedAccount = (kind) => USED_ACCOUNT[kind] || USED_ACCOUNT.blank;

module.exports = { KINDS, WORDS, STOCK_ACCOUNT, USED_ACCOUNT, isKind, stockAccount, usedAccount };
