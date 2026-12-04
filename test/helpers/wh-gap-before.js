'use strict';

// A workshop's return (WR-…) as it was saved before «no printing in house» (Management, 3 Dec 2026; picture ni-w4a,
// docs/warehouse/decisions.md W-93): its gap waits for Management's decision (W-10) instead of being booked to the
// printer or workshop at once. Returns saved since are charged by default (src/wh-house.js applyBack); this takes that
// default charge back (its pieces back at the workshop's place, its moves gone), so a test can decide a gap the way the
// older data still holds it.
const stock = require('../../src/stock');

function gapAsBefore(db, wr) {
  const moves = (db.stockMoves || []).filter((mv) => mv.noteId === wr.id && mv.kind === 'charge');
  for (const mv of moves) {
    stock.undoMove(db, mv, wr.at);
    db.stockMoves.splice(db.stockMoves.indexOf(mv), 1);
  }
  delete wr.decision;
  wr.status = 'waiting';
  return wr;
}

module.exports = { gapAsBefore };
