// The store listing: texts within the stores' limits in both languages, and the committed pictures in the
// sizes the stores take.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { SETS } from '../scripts/store-screenshots.mjs';

const STORE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'store');
const listing = JSON.parse(fs.readFileSync(path.join(STORE, 'listing.json'), 'utf8'));
const shots = JSON.parse(fs.readFileSync(path.join(STORE, 'screenshots.json'), 'utf8'));
const length = (s) => [...s].length; // the stores count characters, not bytes
// Things the listing must not promise: cash on delivery (payment at launch is prepayment only), licensed
// characters, prices, rankings.
const NEVER = [/cash on delivery/i, /الدفع عند الاستلام/, /marvel/i, /مارفل/, /#1|number one|الأول في|best app/i, /EGP|ج\.م|جنيه/];

describe('store listing texts', () => {
  for (const lang of ['ar', 'en']) {
    const t = listing[lang];
    const description = t.description.join('\n');
    it(`${lang}: every text fits its store's limit`, () => {
      assert.ok(length(t.play.title) <= listing.limits.play.title, `Play title: ${length(t.play.title)}`);
      assert.ok(length(t.play.short) <= listing.limits.play.short, `Play short description: ${length(t.play.short)}`);
      assert.ok(length(description) <= listing.limits.play.full);
      assert.ok(length(t.apple.name) <= listing.limits.apple.name, `Apple name: ${length(t.apple.name)}`);
      assert.ok(length(t.apple.subtitle) <= listing.limits.apple.subtitle, `Apple subtitle: ${length(t.apple.subtitle)}`);
      assert.ok(length(t.apple.promo) <= listing.limits.apple.promo, `Apple promotional text: ${length(t.apple.promo)}`);
      assert.ok(length(t.apple.keywords) <= listing.limits.apple.keywords, `Apple keywords: ${length(t.apple.keywords)}`);
      assert.ok(description.length > 400 && t.whatsNew);
    });
    it(`${lang}: nothing the shop must not promise`, () => {
      const captions = shots.screens.map((s) => `${s.caption[lang].title} ${s.caption[lang].sub}`).join(' ');
      const all = [description, ...Object.values(t.play), ...Object.values(t.apple), captions, shots.feature[lang].title, shots.feature[lang].sub].join('\n');
      for (const re of NEVER) assert.doesNotMatch(all, re);
    });
  }
  it('the links are the shop\'s own pages', () => {
    for (const k of ['privacyUrl', 'supportUrl', 'marketingUrl']) assert.match(listing.common[k], /^https:\/\/ebda3\.me(\/|$)/);
  });
});

describe('store pictures', () => {
  for (const [name, set] of Object.entries(SETS).filter(([, s]) => s.committed)) {
    for (const lang of ['ar', 'en']) {
      it(`${name}/${lang}: one picture per screen, ${set.width} x ${set.height}, no transparency`, async () => {
        const dir = path.join(STORE, 'screenshots', name, lang);
        const files = fs.readdirSync(dir).sort();
        assert.deepEqual(files, shots.screens.map((s, i) => `${i + 1}-${s.name}.jpg`));
        assert.ok(files.length >= 2 && files.length <= 8, 'Google Play takes 2 to 8 phone pictures');
        for (const f of files) {
          const m = await sharp(path.join(dir, f)).metadata();
          assert.deepEqual([m.width, m.height, m.hasAlpha, m.format], [set.width, set.height, false, 'jpeg'], f);
          assert.ok(fs.statSync(path.join(dir, f)).size < 8 * 1024 * 1024, `${f} is over 8 MB`);
        }
      });
    }
  }
  it('Google Play feature graphic: 1024 x 500, no transparency', async () => {
    for (const lang of ['ar', 'en']) {
      const m = await sharp(path.join(STORE, 'screenshots', `play-feature-graphic-${lang}.png`)).metadata();
      assert.deepEqual([m.width, m.height, m.hasAlpha], [1024, 500, false]);
    }
  });
  it('Google Play: no picture is longer than 2.3 times its width', () => {
    assert.ok(SETS.play.height / SETS.play.width <= 2.3);
  });
});
