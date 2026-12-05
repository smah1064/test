// Lot C (prefix fc-), #340: which recipe (fc-recipes.js) makes which picture, and which sheet page lays which pictures side by
// side. Read by fc-shoot.js. File names: img/<frame id>-<lang>-<width>[-<n>-<name>].png (lots-brief.md).
const SHOTS = {};
const shot = (out, lang, width, recipe, arg, more) => { SHOTS[out] = Object.assign({ out, lang, width, recipe, arg: arg || null }, more || {}); };

// f31, strip S5: under 1,000, the black swatch greyed; tapped: the dialog
shot('f31-ar-360-1-swatch', 'ar', 360, 'under');
shot('f31-ar-360-2-dialog', 'ar', 360, 'under', { ask: true });
// f32, strip S5: 1,000 on «أبيض مطفي», before
shot('f32-ar-360-1-canvas', 'ar', 360, 'white');
shot('f32-ar-360-2-sheet', 'ar', 360, 'white', { sheet: true });
// f33: the move dialog (and at 360 x 640: its buttons in view, the lines scroll)
shot('f33-ar-360-1-dialog', 'ar', 360, 'white', { sheet: true, move: true });
shot('f33-ar-360-2-640', 'ar', 360, 'white', { sheet: true, move: true }, { height: 640 });
// f34: after the move
shot('f34-ar-360-1-canvas', 'ar', 360, 'moved');
shot('f34-ar-360-2-sheet', 'ar', 360, 'moved', { sheet: true });
shot('f34-ar-360-3-packs', 'ar', 360, 'moved', { sheet: true, packs: true });
// f35, strip S6: the tagline on black: the cards, then hot foil's six colours (fit size, ruling 23)
shot('f35-ar-360-1-cards', 'ar', 360, 'tagCards');
shot('f35-ar-360-2-colours', 'ar', 360, 'tagColours');
// f36, strip S6: the band in raised gloss; a word's bar without the colour tools
shot('f36-ar-360-1-band', 'ar', 360, 'bandGloss');
shot('f36-ar-360-2-word', 'ar', 360, 'nameBar');
// f37, strip S7: a photo refused; the AI row; the hidden photo in the layers list; the warning in the check list
shot('f37-ar-360-1-photo', 'ar', 360, 'photo');
shot('f37-ar-360-2-more', 'ar', 360, 'more');
shot('f37-ar-360-3-layers', 'ar', 360, 'layers');
shot('f37-ar-360-4-check', 'ar', 360, 'check');
// f38 and its English twin f39 (1366)
shot('f38-ar-1366', 'ar', 1366, 'outside');
shot('f39-en-1366', 'en', 1366, 'outside');
// f40: the English twins of f33 and f35
shot('f40-en-360-1-dialog', 'en', 360, 'white', { sheet: true, move: true });
shot('f40-en-360-2-cards', 'en', 360, 'tagCards');
shot('f40-en-360-3-colours', 'en', 360, 'tagColours');
// f41, strip S7: back to «أبيض مطفي»
shot('f41-ar-360', 'ar', 360, 'back');

// the sheet pages: a frame's shots side by side with their captions (fc-sheet.js holds the captions)
const SHEETS = [
  { page: 'fc-f31-black-under-1000.html', lang: 'ar', out: 'f31-ar-360', needs: ['f31-ar-360-1-swatch', 'f31-ar-360-2-dialog'] },
  { page: 'fc-f32-white-before.html', lang: 'ar', out: 'f32-ar-360', needs: ['f32-ar-360-1-canvas', 'f32-ar-360-2-sheet'] },
  { page: 'fc-f33-move-dialog.html', lang: 'ar', out: 'f33-ar-360', needs: ['f33-ar-360-1-dialog', 'f33-ar-360-2-640'] },
  { page: 'fc-f34-after-move.html', lang: 'ar', out: 'f34-ar-360', needs: ['f34-ar-360-1-canvas', 'f34-ar-360-2-sheet', 'f34-ar-360-3-packs'] },
  { page: 'fc-f35-row-on-black.html', lang: 'ar', out: 'f35-ar-360', needs: ['f35-ar-360-1-cards', 'f35-ar-360-2-colours'] },
  { page: 'fc-f36-clear-gloss-no-ink.html', lang: 'ar', out: 'f36-ar-360', needs: ['f36-ar-360-1-band', 'f36-ar-360-2-word'] },
  { page: 'fc-f37-photo-ai-layers-check.html', lang: 'ar', out: 'f37-ar-360', needs: ['f37-ar-360-1-photo', 'f37-ar-360-2-more', 'f37-ar-360-3-layers', 'f37-ar-360-4-check'] },
  { page: 'fc-f40-english-twins.html', lang: 'en', out: 'f40-en-360', needs: ['f40-en-360-1-dialog', 'f40-en-360-2-cards', 'f40-en-360-3-colours'] },
  { page: 'fc-s5-strip.html', lang: 'ar', out: 'fc-s5-ar-360', needs: ['f31-ar-360-1-swatch', 'f31-ar-360-2-dialog', 'f32-ar-360-1-canvas', 'f32-ar-360-2-sheet'] },
  { page: 'fc-s6-strip.html', lang: 'ar', out: 'fc-s6-ar-360', needs: ['f35-ar-360-1-cards', 'f35-ar-360-2-colours', 'f36-ar-360-1-band', 'f36-ar-360-2-word'] },
  { page: 'fc-s7-strip.html', lang: 'ar', out: 'fc-s7-ar-360', needs: ['f37-ar-360-1-photo', 'f37-ar-360-2-more', 'f37-ar-360-3-layers', 'f37-ar-360-4-check', 'f41-ar-360'] }
];
SHEETS.forEach((s) => { s.width = 32 + s.needs.length * 376; });

module.exports = { SHOTS, SHEETS };
