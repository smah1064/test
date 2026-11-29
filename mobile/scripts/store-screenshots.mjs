#!/usr/bin/env node
// The store screenshots for the إبداع apps: real shop pages, opened the way the app opens them, each set in a
// plain phone outline under a short caption, in Arabic and English.
//
//   EBDA3_SITE_DIR=<checkout of the newest website> node scripts/store-screenshots.mjs [--only play|ios-6.9|ios-6.3]
//
// The website on this branch is an older copy, so point EBDA3_SITE_DIR at a checkout of the branch the live
// site is deployed from ("npm ci" done there). Nothing is taken from the live site and no customer data is
// shown: the script starts its own empty copy of the shop.
//
// Output: store/screenshots/<set>/<lang>/<n>-<name>.jpg (JPEG, no transparency, as both stores accept), and
// store/screenshots/play-feature-graphic-<lang>.png (1024 x 500). The texts are in store/screenshots.json.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startSite, SITE_DIR } from '../test/helpers/site.mjs';
import { appPage, launchBrowser, wait } from '../test/helpers/app-page.mjs';

const MOBILE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(MOBILE, 'store', 'screenshots');
const SPEC = JSON.parse(fs.readFileSync(path.join(MOBILE, 'store', 'screenshots.json'), 'utf8'));

// The sets. Sizes are the stores' pixels; `platform` is which app the pages are opened as.
export const SETS = {
  play: { width: 1080, height: 1920, platform: 'android', committed: true },
  'ios-6.9': { width: 1290, height: 2796, platform: 'ios', committed: true },
  'ios-6.3': { width: 1179, height: 2556, platform: 'ios', committed: false },
};

const PHONE_CSS_WIDTH = 390; // the width the shop is laid out at inside the outline
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;
if (only && !SETS[only]) {
  console.error(`Unknown set "${only}". Sets: ${Object.keys(SETS).join(', ')}`);
  process.exit(2);
}

// The captions use the shop's own font (Cairo), read from the website's files and put inside the page: a page
// that is not the shop's may not load the shop's fonts by address.
const FONT_RANGES = {
  arabic: 'U+0600-06FF,U+0750-077F,U+0870-08FF,U+200C-200E,U+2010-2011,U+FB50-FDFF,U+FE70-FEFC',
  latin: 'U+0000-00FF,U+0131,U+0152-0153,U+2000-206F,U+20AC,U+2122',
};
const fontFace = () => ['400', '700'].flatMap((w) => Object.entries(FONT_RANGES).map(([script, range]) => {
  const file = path.join(SITE_DIR, 'public', 'fonts', 'files', `cairo-${script}-${w}-normal.woff2`);
  return `@font-face{font-family:Cairo;font-weight:${w};unicode-range:${range};src:url(data:font/woff2;base64,${fs.readFileSync(file).toString('base64')}) format('woff2');}`;
})).join('');

/** The layout of one finished picture: where the caption and the phone outline sit, in the picture's pixels. */
function layout({ width, height }) {
  const u = width / 1080; // every measure below is for a 1080-wide picture
  const captionTop = Math.round(height * 0.055);
  const captionHeight = Math.round(250 * u);
  const bezel = Math.round(14 * u);
  const phoneWidth = Math.round(width * 0.8);
  const phoneTop = captionTop + captionHeight + Math.round(40 * u);
  const screenWidth = phoneWidth - 2 * bezel;
  const screenHeight = height - phoneTop - bezel + Math.round(4 * u); // the phone runs off the bottom edge
  return { u, captionTop, captionHeight, bezel, phoneWidth, phoneTop, screenWidth, screenHeight };
}

function frameHtml({ set, lang, caption, shot, origin }) {
  const L = layout(set);
  const rtl = lang === 'ar';
  return `<!doctype html><html lang="${lang}" dir="${rtl ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><style>
${fontFace(origin)}
html,body{margin:0;width:${set.width}px;height:${set.height}px;overflow:hidden}
body{font-family:Cairo,sans-serif;background:linear-gradient(160deg,#fff0eb 0%,#fafaf7 45%,#eef2f8 100%);position:relative}
.cap{position:absolute;top:${L.captionTop}px;left:${70 * L.u}px;right:${70 * L.u}px;height:${L.captionHeight}px;
  display:flex;flex-direction:column;justify-content:center;text-align:center;color:#171a21}
.cap h1{margin:0;font-weight:700;font-size:${68 * L.u}px;line-height:1.25}
.cap h1 em{font-style:normal;color:#ca3d1a}
.cap p{margin:${10 * L.u}px 0 0;font-weight:400;font-size:${34 * L.u}px;line-height:1.4;color:#4a5160}
.phone{position:absolute;top:${L.phoneTop}px;left:${(set.width - L.phoneWidth) / 2}px;width:${L.phoneWidth}px;
  box-sizing:border-box;padding:${L.bezel}px ${L.bezel}px 0;background:#171a21;
  border-radius:${64 * L.u}px ${64 * L.u}px 0 0;box-shadow:0 ${30 * L.u}px ${90 * L.u}px rgba(16,24,40,.28)}
.phone img{display:block;width:${L.screenWidth}px;height:${L.screenHeight}px;border-radius:${50 * L.u}px ${50 * L.u}px 0 0}
</style></head><body>
<div class="cap"><h1>${caption.title}</h1><p>${caption.sub}</p></div>
<div class="phone"><img src="data:image/png;base64,${shot.toString('base64')}"></div>
</body></html>`;
}

function featureHtml({ lang, origin, photo }) {
  const t = SPEC.feature[lang];
  const rtl = lang === 'ar';
  return `<!doctype html><html lang="${lang}" dir="${rtl ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><style>
${fontFace(origin)}
html,body{margin:0;width:1024px;height:500px;overflow:hidden}
body{font-family:Cairo,sans-serif;background:linear-gradient(120deg,#fff0eb 0%,#fafaf7 55%,#eef2f8 100%);display:flex;align-items:center}
.txt{flex:1;padding:0 56px;color:#171a21}
.txt img{height:74px;display:block;margin-bottom:22px}
.txt h1{margin:0;font-size:50px;line-height:1.25;font-weight:700}
.txt h1 em{font-style:normal;color:#ca3d1a}
.txt p{margin:12px 0 0;font-size:24px;color:#4a5160}
.pic{width:430px;height:500px;object-fit:cover;flex:none}
</style></head><body>
<div class="txt"><img src="${origin}/img/logo-${lang}.svg" alt=""><h1>${t.title}</h1><p>${t.sub}</p></div>
<img class="pic" src="${photo}" alt="">
</body></html>`;
}

/** Settles a shop page for its picture: fonts in, pictures loaded, nothing mid-animation. */
async function settle(page) {
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(async () => {
    const pics = [...document.images].filter((i) => {
      const r = i.getBoundingClientRect();
      return r.top < innerHeight * 1.5 && r.bottom > 0;
    });
    await Promise.all(pics.map((i) => (i.complete ? null : new Promise((r) => { i.onload = i.onerror = r; }))));
  });
  await wait(900);
}

async function main() {
  const site = await startSite();
  const browser = await launchBrowser();
  const made = [];
  try {
    for (const [setName, set] of Object.entries(SETS)) {
      if (only ? only !== setName : !set.committed) continue;
      for (const lang of ['ar', 'en']) {
        const dir = path.join(OUT, setName, lang);
        fs.rmSync(dir, { recursive: true, force: true });
        fs.mkdirSync(dir, { recursive: true });
        for (const [i, screen] of SPEC.screens.entries()) {
          const shot = await shoot(browser, site, set, lang, screen);
          const page = await browser.newPage({ viewport: { width: set.width, height: set.height }, deviceScaleFactor: 1 });
          await page.setContent(frameHtml({ set, lang, caption: screen.caption[lang], shot, origin: site.origin }), { waitUntil: 'load' });
          await page.evaluate(() => document.fonts.ready);
          const file = path.join(dir, `${i + 1}-${screen.name}.jpg`);
          await page.screenshot({ path: file, type: 'jpeg', quality: 88 });
          await page.close();
          made.push(path.relative(MOBILE, file));
        }
      }
    }
    if (!only || only === 'play') {
      for (const lang of ['ar', 'en']) {
        const page = await browser.newPage({ viewport: { width: 1024, height: 500 }, deviceScaleFactor: 1 });
        await page.setContent(featureHtml({ lang, origin: site.origin, photo: site.origin + SPEC.feature.photo }), { waitUntil: 'load' });
        await page.evaluate(() => document.fonts.ready);
        await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0));
        const file = path.join(OUT, `play-feature-graphic-${lang}.png`);
        await page.screenshot({ path: file, type: 'png', omitBackground: false });
        await page.close();
        made.push(path.relative(MOBILE, file));
      }
    }
  } finally {
    await browser.close();
    await site.stop();
  }
  console.log(`Made ${made.length} pictures from the website in ${SITE_DIR}:`);
  for (const f of made) console.log('  ' + f);
}

/** One shop page as the app shows it, at exactly the outline's pixels. */
async function shoot(browser, site, set, lang, screen) {
  const L = layout(set);
  const scale = L.screenWidth / PHONE_CSS_WIDTH;
  const viewport = { width: PHONE_CSS_WIDTH, height: Math.round(L.screenHeight / scale) };
  const app = await appPage(browser, site, { platform: set.platform, lang, viewport, scale, config: null });
  try {
    await app.page.goto(site.origin + screen.path, { waitUntil: 'load' });
    await settle(app.page);
    if (screen.waitFor) await app.page.waitForSelector(screen.waitFor, { state: 'visible', timeout: 20000 });
    if (screen.scrollTo) {
      await app.page.evaluate((sel) => {
        const el = document.querySelector(sel);
        if (!el) throw new Error(`Nothing matches ${sel}`);
        const header = document.querySelector('.site-header');
        const top = el.getBoundingClientRect().top + scrollY - (header ? header.getBoundingClientRect().height : 0) - 12;
        document.documentElement.style.scrollBehavior = 'auto';
        scrollTo(0, top);
      }, screen.scrollTo);
    }
    if (screen.wait) await wait(screen.wait); // e.g. until a passing notice has gone
    if (screen.hide) await app.page.addStyleTag({ content: `${screen.hide}{visibility:hidden !important}` });
    await settle(app.page);
    const shown = await app.page.evaluate((banned) => {
      const found = [];
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = w.nextNode(); n; n = w.nextNode()) {
        const hit = banned.find((b) => n.nodeValue.includes(b));
        if (!hit) continue;
        const r = n.parentElement.getBoundingClientRect();
        if (r.bottom > 0 && r.top < innerHeight && r.width > 0 && getComputedStyle(n.parentElement).visibility !== 'hidden') found.push(hit);
      }
      return found;
    }, SPEC.neverShow);
    if (shown.length) throw new Error(`${screen.name} (${lang}) shows "${shown[0]}", which the store pictures must not show`);
    return await app.page.screenshot({ type: 'png' });
  } finally {
    await app.close();
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
