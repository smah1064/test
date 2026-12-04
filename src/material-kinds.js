'use strict';

/**
 * Blanks vs production supplies (owner's rule and answers, 3 Dec 2026, #202): every stock item is one of four kinds,
 * never one word for two, and each kind has its own stock and cost accounts in the books.
 *
 * - blank («خامة سادة»): the piece a product is made on (a blank T-shirt, a blank mug…), counted in pieces, one per
 *   order piece (the only kind a product's recipe takes).
 * - supply («مستلزمات إنتاج»): what is used up making it (thread, paper rolls, DTF film, ink…). Handed to a printer or
 *   workshop, it counts as spent that day, on that house's work; what they give back goes back into stock.
 * - packaging («تغليف»): its own kind.
 * - ready («منتج جاهز (مرتجع)»): ONLY a made item a customer sent back (owner, 3 Dec evening: "Ready made products only
 *   for returned items"). Nobody adds or buys one by hand, and nothing is made ahead (no stock jobs). Kept at its full
 *   cost (blank + the printer's or workshop's charge); Management alone decides on arrival: kept or waste. Kept, it can
 *   fill a matching new paid order or be given as a gift.
 *
 * The one table the warehouse, the stock moves and the books all read (no second copy of these numbers anywhere).
 */
const KINDS = ['blank', 'supply', 'packaging', 'ready'];

const WORDS = {
  blank: { en: 'Blank', ar: 'خامة سادة', enPlural: 'Blanks', arPlural: 'خامات سادة' },
  supply: { en: 'Production supply', ar: 'مستلزمات إنتاج', enPlural: 'Production supplies', arPlural: 'مستلزمات إنتاج' },
  packaging: { en: 'Packaging', ar: 'تغليف', enPlural: 'Packaging', arPlural: 'تغليف' },
  ready: { en: 'Ready-made (returned)', ar: 'منتج جاهز (مرتجع)', enPlural: 'Ready-made (returned)', arPlural: 'منتجات جاهزة (مرتجعة)' },
};

/** Stock (asset) account of each kind: 1300 «المخزون» is their group. */
const STOCK_ACCOUNT = { blank: '1310', supply: '1330', packaging: '1340', ready: '1345' };
/** Cost account when it is used (a returned piece filling a new order is that order's piece: with the blanks). */
const USED_ACCOUNT = { blank: '5100', supply: '5110', packaging: '5150', ready: '5100' };

const isKind = (k) => KINDS.includes(k);
const stockAccount = (kind) => STOCK_ACCOUNT[kind] || STOCK_ACCOUNT.blank;
const usedAccount = (kind) => USED_ACCOUNT[kind] || USED_ACCOUNT.blank;

module.exports = { KINDS, WORDS, STOCK_ACCOUNT, USED_ACCOUNT, isKind, stockAccount, usedAccount };
