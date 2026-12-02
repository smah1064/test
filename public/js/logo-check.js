/*
 * Is an uploaded picture a logo or a photo, and how many colours has it? (Owner, 29 Nov 2026, via the CNC & Laser
 * chat: the Ramadan lanterns take logo files, SVG / PDF / AI / EPS, but no photos, as their plaque is engraved in one
 * tone.) The editor draws every upload to pixels, so a logo file with a photo inside looks like any other picture:
 * this tells them apart by their colours. A drawing has a few flat colours (and the soft edges between them, and maybe
 * a gradient); a photo has its colours spread over hundreds of shades.
 *
 * logoColours(rgba) → { opaque, shades, photo, colours }:
 *   opaque   share of the picture that is drawn (alpha at least half);
 *   shades   how many of 32 768 colour bins (5 bits a channel) hold at least 0.05 % of the drawn pixels;
 *   photo    true when shades > PHOTO_SHADES;
 *   colours  the main colours (at least 3 % of the drawn pixels, 4 levels a channel), white left out: white is
 *            not engraved, so a black logo on white is one tone. Two or more: the colours will merge when engraved.
 * Used in the browser (window.POD_LOGO) and on the server (require), the same rule for both.
 */
(function (root) {
  'use strict';

  // Measured on the shop's own pictures (29 Nov): 124 product photos have 133 to 475 shades; 255 vector drawings 1 to
  // 154 (only one, a crowded sticker sheet, over 100); the stickers 1 to 17; gradient logos about 50 to 80.
  const PHOTO_SHADES = 120;
  const MAX_SAMPLES = 250000;

  function logoColours(data) {
    const n = Math.floor((data && data.length) / 4) || 0;
    const step = Math.max(1, Math.ceil(n / MAX_SAMPLES));
    const fine = new Uint32Array(32768);
    const coarse = new Uint32Array(64);
    let drawn = 0;
    let seen = 0;
    for (let i = 0; i < n; i += step) {
      seen++;
      const k = i * 4;
      if (data[k + 3] < 128) continue;
      drawn++;
      const r = data[k];
      const g = data[k + 1];
      const b = data[k + 2];
      fine[((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3)]++;
      if (!(r > 230 && g > 230 && b > 230)) coarse[((r >> 6) << 4) | ((g >> 6) << 2) | (b >> 6)]++;
    }
    let shades = 0;
    let colours = 0;
    if (drawn) {
      for (const c of fine) if (c / drawn >= 0.0005) shades++;
      for (const c of coarse) if (c / drawn >= 0.03) colours++;
    }
    return { opaque: seen ? drawn / seen : 0, shades, photo: shades > PHOTO_SHADES, colours };
  }

  const api = { logoColours, PHOTO_SHADES };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.POD_LOGO = api;
})(typeof window !== 'undefined' ? window : this);
