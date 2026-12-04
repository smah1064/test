'use strict';

/**
 * Shared plumbing for the browser (end-to-end) tests: a real server on a free
 * port with a throwaway DATA_DIR, a Chromium browser, and small in-page
 * helpers that drive the design editor and read back the print files.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execSync } = require('child_process');
const { createApp } = require('../../src/app');

/** Playwright is installed globally in CI images; fall back to `npm root -g` when NODE_PATH isn't set. */
function loadPlaywright() {
  try {
    return require('playwright');
  } catch (e) {
    const root = execSync('npm root -g', { encoding: 'utf8' }).trim();
    return require(path.join(root, 'playwright'));
  }
}

const OPEN_LIMITS = Object.fromEntries(
  ['designs', 'designsAll', 'orders', 'shares', 'artwork', 'draftSave'].map((k) => [k, [{ max: 1e6, ms: 1000 }]]),
);

/**
 * `options`: more createApp options. (Tests: an order placed through the server without a way to pay arrives paid in
 * advance and confirmed; one placed at checkout names its way and waits for the money, as on the real site.)
 */
async function startServer(options = {}) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-e2e-'));
  const shop = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret', limits: OPEN_LIMITS, cleanupEvery: 0, ...options });
  // («التسويق», stage 1: until src/app.js mounts src/marketing-routes.js itself (the [MERGE] issue's list), its routes are
  // put in front of the shop here, so the site's counter has its server. Once app.locals.marketing exists, nothing is added.)
  const mk = shop.locals.marketing ? null : require('../marketing-server').wrap(shop, dataDir);
  const app = mk ? mk.app : shop;
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  // Paying in advance (the only way) needs where to pay (the owner's details, QA #24 / #30): a test shop gets some,
  // unless the test is about a shop without them (noPayDetails).
  if (!options.noPayDetails) {
    const login = await fetch(`${base}/api/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: options.adminPassword || 'secret' }) });
    const { token } = await login.json();
    await fetch(`${base}/api/admin/pay-settings`, { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ wallet: '01012345678', instapay: 'shop@instapay', holdHours: 48 }) });
  }
  return {
    base,
    dataDir,
    // (The shop's store, for a test that needs a state the screens can no longer make, e.g. data from before a fix.)
    store: shop.locals.store,
    async close() {
      if (mk) mk.marketing.close();
      if (server.closeAllConnections) server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
      fs.rmSync(dataDir, { recursive: true, force: true });
    },
  };
}

/** A fresh browser context (own localStorage / IndexedDB, so no drafts leak between tests), English UI. */
async function newContext(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1 });
  // The editor's print check before adding to the cart is the shop's own sheet (QA #25, once the browser's confirm box,
  // which the tests accepted): answered "Add anyway" as the box was, its points kept in window.__checkAsked. A test
  // that answers it itself sets window.__keepCheckAsk.
  await ctx.addInitScript(() => {
    // (Kept in sessionStorage: the cart page, opened next, reads what the editor asked.)
    try { window.__checkAsked = JSON.parse(sessionStorage.getItem('__checkAsked') || '[]'); } catch (e) { window.__checkAsked = []; }
    document.addEventListener('DOMContentLoaded', () => {
      const box = document.getElementById('check-ask');
      if (!box) return;
      new MutationObserver(() => {
        if (box.hidden || window.__keepCheckAsk) return;
        window.__checkAsked.push(box.innerText);
        try { sessionStorage.setItem('__checkAsked', JSON.stringify(window.__checkAsked)); } catch (e) { /* none */ }
        document.getElementById('check-ask-add').click();
      }).observe(box, { attributes: true, attributeFilter: ['hidden'] });
    });
  });
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem('pod-lang', 'en');
    } catch (e) { /* ignore */ }
  });
  return ctx;
}

/** Open the editor for a product and wait until it has booted (window.__editor is set last). */
async function openEditor(ctx, base, productId, extra = '') {
  const page = await ctx.newPage();
  page.on('dialog', (d) => d.accept().catch(() => {}));
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.errors = errors;
  await page.goto(`${base}/editor?product=${encodeURIComponent(productId)}${extra}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product, null, { timeout: 30000 });
  await page.evaluate(installPageHelpers);
  return page;
}

/**
 * In-page helpers (window.__t): decode a PNG blob into RGBA pixels, read the
 * PNG header, and measure "ink" (non-transparent pixels) in a region.
 */
function installPageHelpers() {
  if (window.__t) return;
  const pngSize = async (blob) => {
    const v = new DataView(await blob.slice(0, 32).arrayBuffer());
    const sig = v.getUint32(0) === 0x89504e47 && v.getUint32(12) === 0x49484452; // \x89PNG ... IHDR
    return { png: sig, width: v.getUint32(16), height: v.getUint32(20), type: blob.type, bytes: blob.size };
  };
  /** Decode without colour management or premultiplication so the bytes are what the PNG holds. */
  const decode = async (blob) => {
    const bmp = await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    const c = document.createElement('canvas');
    c.width = bmp.width;
    c.height = bmp.height;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(bmp, 0, 0);
    return { width: c.width, height: c.height, data: ctx.getImageData(0, 0, c.width, c.height).data };
  };
  /** Bounding box, ink count (alpha-weighted) and binary mask of non-transparent pixels. */
  const ink = (img, threshold = 128) => {
    const { width: W, height: H, data } = img;
    let x0 = W, y0 = H, x1 = -1, y1 = -1, sum = 0;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const a = data[(y * W + x) * 4 + 3];
        sum += a / 255;
        if (a >= threshold) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
      }
    }
    return x1 < 0 ? { empty: true, ink: sum } : { empty: false, ink: sum, x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  };
  /** Binary mask (alpha >= threshold) of the ink's bounding box. */
  const mask = (img, box, threshold = 128) => {
    const m = new Uint8Array(box.w * box.h);
    for (let y = 0; y < box.h; y++) for (let x = 0; x < box.w; x++) m[y * box.w + x] = img.data[((box.y + y) * img.width + box.x + x) * 4 + 3] >= threshold ? 1 : 0;
    return { w: box.w, h: box.h, m };
  };
  /** Sizes of the 8-connected components of a mask, biggest first. */
  const components = (mk) => {
    const { w, h, m } = mk;
    const seen = new Uint8Array(w * h);
    const sizes = [];
    const stack = new Int32Array(w * h);
    for (let i = 0; i < w * h; i++) {
      if (!m[i] || seen[i]) continue;
      let top = 0;
      let n = 0;
      stack[top++] = i;
      seen[i] = 1;
      while (top) {
        const j = stack[--top];
        n++;
        const x = j % w;
        const y = (j - x) / w;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const xx = x + dx;
            const yy = y + dy;
            if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
            const k = yy * w + xx;
            if (m[k] && !seen[k]) { seen[k] = 1; stack[top++] = k; }
          }
        }
      }
      sizes.push(n);
    }
    return sizes.sort((a, b) => b - a);
  };
  /** Intersection over union of two masks laid over each other at their top-left corners (after resampling b to a's box). */
  const iou = (a, b) => {
    let inter = 0;
    let uni = 0;
    for (let y = 0; y < a.h; y++) {
      for (let x = 0; x < a.w; x++) {
        const av = a.m[y * a.w + x];
        const bx = Math.min(b.w - 1, Math.floor((x * b.w) / a.w));
        const by = Math.min(b.h - 1, Math.floor((y * b.h) / a.h));
        const bv = b.m[by * b.w + bx];
        if (av && bv) inter++;
        if (av || bv) uni++;
      }
    }
    return uni ? inter / uni : 1;
  };
  const blobToBase64 = async (blob) => {
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s);
  };
  window.__t = { pngSize, decode, ink, mask, components, iou, blobToBase64 };
}

/** Physical print size and the DPI the editor should export at (300, unless the canvas caps in editor.js apply). */
const TARGET_DPI = 300;
const MAX_PRINT_PIXELS = 16e6;
const MAX_PRINT_SIDE = 8000;
function expectedPrint(product, side, sizeId, tileCm = null) {
  const size = product.sizes.find((z) => z.id === sizeId);
  const k = (size && size.printScale) || 1;
  const a = side.printArea;
  // Fabric patterns: the print file is one tile, printed tileCm wide (what the server records as the side's size).
  const widthIn = product.pattern ? (tileCm || product.pattern.tile) / 2.54 : side.printWidthIn * k;
  const heightIn = (widthIn * a.h) / a.w;
  const bleed = product.pattern ? 0 : side.bleedIn || 0;
  const wb = widthIn + 2 * bleed;
  const hb = heightIn + 2 * bleed;
  const dpi = Math.min(TARGET_DPI, Math.sqrt(MAX_PRINT_PIXELS / (wb * hb)), MAX_PRINT_SIDE / Math.max(wb, hb));
  return { widthIn, heightIn, bleed, wb, hb, dpi, width: Math.round(wb * dpi), height: Math.round(hb * dpi) };
}

module.exports = { loadPlaywright, startServer, newContext, openEditor, installPageHelpers, expectedPrint, TARGET_DPI };

/**
 * Minimal PNG decoder (8-bit greyscale/RGB/RGBA, non-interlaced), with no colour
 * management, so two files can be compared on exactly the pixel values they store.
 * Returns { width, height, data: RGBA Buffer, density (pixels per inch from pHYs, or null) }.
 */
function decodePng(buf) {
  const zlib = require('zlib');
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error('not a PNG');
  let off = 8;
  let ihdr = null;
  let density = null;
  const idat = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString('latin1', off + 4, off + 8);
    const body = buf.subarray(off + 8, off + 8 + len);
    if (type === 'IHDR') ihdr = { width: body.readUInt32BE(0), height: body.readUInt32BE(4), depth: body[8], color: body[9], interlace: body[12] };
    else if (type === 'IDAT') idat.push(body);
    else if (type === 'pHYs' && body[8] === 1) density = body.readUInt32BE(0) * 0.0254;
    else if (type === 'IEND') break;
    off += 12 + len;
  }
  const channels = { 0: 1, 2: 3, 4: 2, 6: 4 }[ihdr.color];
  if (ihdr.depth !== 8 || !channels || ihdr.interlace) throw new Error(`unsupported PNG (depth ${ihdr.depth}, colour type ${ihdr.color}, interlace ${ihdr.interlace})`);
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const { width: W, height: H } = ihdr;
  const stride = W * channels;
  const px = Buffer.alloc(H * stride);
  let prev = Buffer.alloc(stride);
  for (let y = 0; y < H; y++) {
    const f = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    const cur = px.subarray(y * stride, (y + 1) * stride);
    for (let i = 0; i < stride; i++) {
      const a = i >= channels ? cur[i - channels] : 0;
      const b = prev[i];
      const c = i >= channels ? prev[i - channels] : 0;
      let v = line[i];
      if (f === 1) v += a;
      else if (f === 2) v += b;
      else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      cur[i] = v & 255;
    }
    prev = cur;
  }
  if (channels === 4) return { width: W, height: H, data: px, density };
  const data = Buffer.alloc(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    const g = channels <= 2;
    data[i * 4] = px[i * channels];
    data[i * 4 + 1] = g ? px[i * channels] : px[i * channels + 1];
    data[i * 4 + 2] = g ? px[i * channels] : px[i * channels + 2];
    data[i * 4 + 3] = channels === 2 ? px[i * 2 + 1] : channels === 4 ? px[i * 4 + 3] : 255;
  }
  return { width: W, height: H, data, density };
}

module.exports.decodePng = decodePng;

/**
 * The editor shows a − 1 + counter for one piece (phones, and computers since the owner's go of 26 Nov); the
 * size-and-colour table is one click away ("Another size too"). Tests that type into the table open it first.
 */
async function openQtyTable(page) {
  await page.waitForSelector('#qty-field .qty-in, #qty-field [data-qgrid]', { timeout: 15000 });
  const more = await page.$('#qty-field [data-qgrid]');
  if (more) await more.click();
  await page.waitForSelector('#qty-field .qty-in', { timeout: 15000 });
}
module.exports.openQtyTable = openQtyTable;

/**
 * Open one of the dashboard's screens (its new layout, QA #67): the side menu's link on a computer (≥ 1000 px), else
 * the phone's bottom bar, else «المزيد» / More and the sheet's link. Waits until the screen (#tab-<tab>) shows.
 */
async function goTab(page, tab) {
  // (Signed in: the side menu or the phone bar is drawn.)
  await page.waitForSelector('#na-nav .na-link:visible, #na-bottom [data-more]:visible', { timeout: 15000 });
  const side = page.locator(`#na-nav [data-tab="${tab}"]`);
  const bar = page.locator(`#na-bottom [data-go="${tab}"]`);
  // wh: «الخامات والمخزون» moved into «المخزن» (W-19, Management 2 Dec 2026): its menu item is hidden for whoever opens
  // «المخزن», and the older screen is the link at the foot of the warehouse's home.
  const inWarehouse = tab === 'materials' && await side.evaluate((el) => el.hidden).catch(() => false)
    && await page.locator('#na-nav [data-tab="warehouse"]').evaluate((el) => !el.hidden).catch(() => false);
  if (inWarehouse) {
    await goTab(page, 'warehouse');
    await page.click('#wh-root [data-wh-old]');
  } else if (await side.isVisible()) await side.click();
  else if (await bar.isVisible()) await bar.click();
  else {
    await page.click('#na-bottom [data-more]');
    await page.click(`#na-sheet [data-go="${tab}"]`);
  }
  await page.waitForSelector(`#tab-${tab}`, { state: 'visible', timeout: 15000 });
}
module.exports.goTab = goTab;

/**
 * Switch the signed-in dashboard's language: the top bar's button on a computer, else More → the language line in
 * the sheet (on a phone the top bar keeps only the search box). The site's header (and its button) is hidden then.
 */
async function switchLang(page) {
  await page.waitForSelector('.na-top [data-lang-toggle]:visible, #na-bottom [data-more]:visible', { timeout: 15000 });
  const top = page.locator('.na-top [data-lang-toggle]');
  if (await top.isVisible()) await top.click();
  else {
    await page.click('#na-bottom [data-more]');
    await page.click('#na-sheet [data-sheet="lang"]');
  }
}
module.exports.switchLang = switchLang;

/**
 * The send form (#143): pick a printer or workshop from the comparison (none is picked by itself). `houseId` the one
 * to pick; without it, the first card. Waits until it is ticked.
 */
async function pickHouse(page, key, houseId) {
  const card = houseId ? `#na-panel [data-send-panel="${key}"] [data-send-card="${houseId}"]` : `#na-panel [data-send-panel="${key}"] [data-send-card]`;
  await page.waitForSelector(card);
  await page.locator(card).first().click();
  await page.waitForFunction(([k, h]) => { const r = document.querySelector(`#na-panel [data-send-house="${k}"]:checked`); return r && (!h || r.value === h); }, [key, houseId || '']);
}
module.exports.pickHouse = pickHouse;
