// «شوفه في مكانك» / "View in your room" (#323, Management's yes of 5 Dec 2026), stage 1 in the editor: the live preview
// window's new parts for the six pilot products (public/js/view-room.js, room-draw.js, i18n-room.js; the 3D real size and size
// lines are tested in preview3d-realsize.e2e.js, the drawing in room-draw.e2e.js).
// The switch (the catalogue's `viewRoom`, M7) is the main chat's: until it exists these tests turn it on by answering
// /api/products with `viewRoom: true`. With it off, nothing new loads and the window is exactly as before.
// window.__vrTest (set before the page loads) says what kind of phone it is: { phone, inApp, ability, cameraBuilt }.
// Run: PREVIEW_LOCK=off node --test test/e2e/view-room-323.e2e.js   (SHOTS=1 saves screenshots to SHOT_DIR or the temp folder)
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const os = require('os');
const path = require('path');
const { loadPlaywright, startServer } = require('./helpers');

const SHOTS = Boolean(process.env.SHOTS);
const SHOT_DIR = process.env.SHOT_DIR || os.tmpdir();
const PILOT = ['poster', 'canvas', 'canvaswide', 'calligraphypanel', 'prayermat', 'mug'];
const W = {
  en: { roomTab: 'In a room', btnRoom: 'See it in a room', btn: 'View in your room', lines: 'Size lines', addFirst: 'Add some text, an image or a shape first.', make: 'Make the code', mug440: 'The drawing shows the 325 ml mug; the 440 ml one is a little bigger.', mug440cam: 'The camera view is for the 325 ml mug for now. Choose 325 ml to see it on your table.' },
  ar: { roomTab: 'في أوضة', btnRoom: 'شوفه في أوضة', btn: 'شوفه في مكانك', lines: 'خطوط المقاس', copyDesign: 'انسخ رابط تصميمك', inappAndroid: 'افتحها في Chrome عشان تشوفه في مكانك', copied: 'الرابط اتنسخ' },
};

let browser;
let srv;
before(async () => {
  const { chromium } = loadPlaywright();
  browser = await chromium.launch();
  srv = await startServer();
});
after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

/** A browser context: language, size, kind of phone, and the switch (on unless `off`). */
async function context({ lang = 'en', width = 1366, height = 768, vr = { phone: false }, off = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* none */ } }, lang);
  await ctx.addInitScript((v) => { window.__vrTest = v; }, vr);
  if (!off) {
    await ctx.route('**/api/products', async (route) => {
      const res = await route.fetch();
      const json = await res.json();
      json.viewRoom = true; // (the switch, until the main chat's M7 sends it)
      await route.fulfill({ response: res, json });
    });
  }
  return ctx;
}
/** The editor for a product, booted; `text`: a design to put on it. Page errors are kept in page.errors. */
async function editor(ctx, productId, { text = 'Ebda3', extra = '' } = {}) {
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('dialog', (d) => d.accept().catch(() => {}));
  await page.goto(`${srv.base}/editor?product=${encodeURIComponent(productId)}${extra}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product, null, { timeout: 30000 });
  if (text) await addText(page, text);
  return page;
}
async function addText(page, text) {
  await page.evaluate((txt) => {
    const ed = window.__editor;
    const r = ed.rects(ed.st.side).trim;
    const o = new fabric.IText(txt, { left: r.x + r.w / 2, top: r.y + r.h / 2, originX: 'center', originY: 'center', fontSize: Math.max(12, r.w / 6), fill: '#c0392b' });
    ed.canvas.add(o);
    ed.canvas.fire('object:modified', { target: o });
  }, text);
}
/** Opens the live preview (the phone's button when the computer's is hidden) and waits for it. */
async function openWindow(page) {
  await page.evaluate(() => {
    const b = document.getElementById('preview-open');
    (b && b.offsetParent ? b : document.getElementById('preview-open-m')).click();
  });
  await page.waitForSelector('#pv:not([hidden]) [data-pv-tab].active', { timeout: 30000 });
}
async function tab(page, name) {
  await page.click(`#pv [data-pv-tab="${name}"]`);
  if (name === '3d') await ready3d(page);
  if (name === 'room') await page.waitForSelector('#vr-room-box svg[data-k]', { timeout: 15000 });
}
async function ready3d(page) {
  await page.waitForFunction(() => { const el = document.getElementById('pv-3d'); return el && el.__pod3d; }, null, { timeout: 30000 });
  await page.evaluate(() => document.getElementById('pv-3d').__pod3d.ready);
  await page.waitForTimeout(300);
}
const tabs = (page) => page.evaluate(() => [...document.querySelectorAll('#pv [data-pv-tab]')].filter((b) => !b.hidden).map((b) => b.dataset.pvTab));
const noSideways = (page) => page.evaluate(() => ({ page: document.documentElement.scrollWidth <= window.innerWidth + 1, box: document.querySelector('#pv .pv-box').scrollWidth <= document.querySelector('#pv .pv-box').clientWidth + 1 }));
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOT_DIR, `vr-${name}.png`) }); };

test('switch off: nothing new loads and the window is exactly as before', { timeout: 120000 }, async () => {
  const ctx = await context({ off: true });
  try {
    const page = await editor(ctx, 'poster', { text: '' });
    const asked = [];
    page.on('request', (r) => { if (/view-room|room-draw|i18n-room|qrcode/.test(r.url())) asked.push(r.url()); });
    await openWindow(page);
    await page.waitForTimeout(800);
    assert.deepStrictEqual(await tabs(page), ['real', '3d', 'proof'], 'the tabs of today');
    assert.strictEqual(await page.evaluate(() => document.querySelectorAll('.vr-part, #pv-vr, #pv-ar, #pv-lines-wrap').length), 0);
    assert.strictEqual(await page.evaluate(() => typeof window.POD_VR), 'undefined');
    await tab(page, '3d');
    assert.strictEqual(await page.evaluate(() => document.querySelectorAll('#pv-3d .pv-3d-lines').length), 0, 'no size lines');
    assert.strictEqual(await page.evaluate(() => document.getElementById('pv').classList.contains('vr-on')), false);
    assert.deepStrictEqual(asked, [], 'no file of the feature is asked for');
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('switch on, a product outside the six (T-shirt, business card): the window as before', { timeout: 120000 }, async () => {
  const ctx = await context();
  try {
    for (const id of ['tshirt', 'bizcards']) {
      const page = await editor(ctx, id, { text: '' });
      await openWindow(page);
      await page.waitForTimeout(600);
      assert.ok(!(await tabs(page)).includes('room'), `${id}: no room tab`);
      assert.strictEqual(await page.evaluate(() => document.querySelectorAll('.vr-part').length), 0, `${id}: nothing added`);
      await tab(page, '3d');
      assert.strictEqual(await page.evaluate(() => document.querySelectorAll('#pv-3d .pv-3d-lines').length), 0, `${id}: no size lines`);
      assert.deepStrictEqual(page.errors, [], id);
      await page.close();
    }
  } finally {
    await ctx.close();
  }
});

for (const [lang, width, height, phone] of [['ar', 360, 780, true], ['en', 1366, 768, false]]) {
  test(`the six products, ${lang} ${width}: the tab, the footer, the room, the words, the choices`, { timeout: 400000 }, async () => {
    const ctx = await context({ lang, width, height, vr: { phone } });
    try {
      for (const id of PILOT) {
        const page = await editor(ctx, id);
        await openWindow(page);
        const shown = await tabs(page);
        assert.strictEqual(shown[shown.indexOf('3d') + 1], 'room', `${id}: «في أوضة» right after 3D`);
        assert.strictEqual(await page.textContent('#pv [data-pv-tab="room"]'), W[lang].roomTab);
        await tab(page, '3d');
        // the footer: the tick (on), the button (the room's name until the camera view exists)
        assert.strictEqual(await page.isVisible('#pv-lines-wrap'), true, `${id}: the tick`);
        assert.strictEqual(await page.isChecked('#pv-lines'), true);
        assert.strictEqual((await page.textContent('#pv-ar')).trim(), W[lang].btnRoom, `${id}: the button's name`);
        assert.strictEqual(await page.evaluate(() => document.querySelector('#pv-ar').classList.contains('btn-primary')), true, 'the window\'s one primary');
        assert.strictEqual(await page.evaluate(() => document.querySelectorAll('#pv-3d .pv-3d-lines').length), 1, `${id}: size lines`);
        assert.strictEqual(await page.isVisible('#pv-colour-note'), true, `${id}: the colour note`);
        // the choices row: the mat none; the mug sizes only; the others sizes and colours
        const rows = await page.evaluate(() => ({ row: !document.getElementById('pv-choices').hidden, sizes: document.querySelectorAll('#pv-sizes .chip').length, colours: document.querySelectorAll('#pv-colors .swatch').length }));
        if (id === 'prayermat') assert.deepStrictEqual(rows, { row: false, sizes: 0, colours: 0 }, 'the mat: no choices row');
        else if (id === 'mug') assert.ok(rows.row && rows.sizes === 2 && rows.colours === 0, `mug: ${JSON.stringify(rows)}`);
        else assert.ok(rows.row && rows.sizes >= 2 && rows.colours >= 2, `${id}: ${JSON.stringify(rows)}`);
        assert.deepStrictEqual(await noSideways(page), { page: true, box: true }, `${id}: no sideways scroll on 3D`);
        await shot(page, `${id}-3d-${lang}-${width}`);
        // the button opens the room
        await page.click('#pv-ar');
        await page.waitForSelector('#vr-room-box svg[data-k]', { timeout: 15000 });
        assert.strictEqual(await page.evaluate(() => document.querySelector('#pv [data-pv-tab].active').dataset.pvTab), 'room');
        await page.waitForFunction(() => document.querySelector('#vr-room-box image[data-rd="piece"], #vr-room-box image[data-rd="print"]'), null, { timeout: 15000 }); // (the piece's own picture after its outline; the mug's print on its body)
        const room = await page.evaluate(() => ({
          k: Number(document.querySelector('#vr-room-box svg').dataset.k),
          chips: [...document.querySelectorAll('#pv-sides [data-vr-room]')].map((b) => b.dataset.vrRoom),
          words: (document.getElementById('vr-room-words') || document.getElementById('vr-room-text')).innerText,
          qr: Boolean(document.getElementById('vr-qr')),
          tick: !document.getElementById('pv-lines-wrap').hidden,
          button: !document.getElementById('pv-ar').hidden,
          note: !document.getElementById('pv-colour-note').hidden,
        }));
        assert.ok(room.k > 0, `${id}: the room is drawn`);
        assert.deepStrictEqual(room.chips, ['prayermat', 'mug'].includes(id) ? [] : ['living', 'bedroom'], `${id}: room chips`);
        assert.strictEqual(room.qr, !phone, `${id}: the code card on a computer only`);
        assert.strictEqual(room.tick, false, 'no tick on the room tab');
        assert.strictEqual(room.button, false, 'the button is on 3D only');
        assert.strictEqual(room.note, true, 'the colour note on the room tab');
        if (lang === 'ar') assert.match(room.words, /[٠-٩]/, `${id}: Arabic digits`);
        assert.match(room.words, lang === 'ar' ? /رسم بالمقاس الحقيقي، مش صورة لبيتك\./ : /A drawing at true scale, not a photo of your home\./, `${id}: ar.roomNote`);
        // ar.noAr: a phone that cannot open the camera view (this test phone cannot); never on a computer
        assert.strictEqual(/موبايلك مش بيفتح الكاميرا|Your phone can't open the camera view/.test(room.words), phone, `${id}: ar.noAr`);
        assert.deepStrictEqual(await noSideways(page), { page: true, box: true }, `${id}: no sideways scroll in the room`);
        await shot(page, `${id}-room-${lang}-${width}`);
        assert.deepStrictEqual(page.errors, [], id);
        await page.close();
      }
    } finally {
      await ctx.close();
    }
  });
}

test('a size or colour chosen in the window is the editor\'s own, and the 3D keeps its picture meanwhile', { timeout: 180000 }, async () => {
  const ctx = await context({ lang: 'ar', width: 360, height: 780, vr: { phone: true } });
  try {
    const page = await editor(ctx, 'poster');
    const price0 = await page.textContent('#price');
    await openWindow(page);
    await tab(page, '3d');
    const box0 = await page.evaluate(() => document.getElementById('pv-3d').__pod3d.camera.position.length());
    // watch for «بنجهّز المعاينة…» (no blank flash on a choice: E1 States)
    await page.evaluate(() => {
      window.__flash = 0;
      new MutationObserver(() => { if (document.querySelector('#pv-body .pv-loading')) window.__flash++; }).observe(document.getElementById('pv-body'), { childList: true, subtree: true });
    });
    await page.click('#pv-sizes [data-vr-size="45x60"]');
    await page.waitForFunction(() => window.__editor.st.sizeId === '45x60');
    await page.waitForFunction((d) => { const el = document.getElementById('pv-3d'); return el && el.__pod3d && Math.abs(el.__pod3d.camera.position.length() - d) > 1; }, box0, { timeout: 30000 });
    await ready3d(page);
    assert.strictEqual(await page.evaluate(() => window.__flash), 0, 'the old 3D stays until the new one is ready');
    assert.notStrictEqual(await page.textContent('#price'), price0, 'the editor\'s price follows');
    assert.strictEqual(await page.evaluate(() => document.querySelector('#sizes .active').dataset.size), '45x60', 'the editor\'s own chip');
    assert.strictEqual(await page.evaluate(() => document.querySelector('#pv-sizes .active').dataset.vrSize), '45x60');
    await page.click('#pv-colors [data-vr-color="oak"]');
    await page.waitForFunction(() => window.__editor.st.colorId === 'oak');
    await page.waitForFunction(() => document.querySelector('#pv-colors .active') && document.querySelector('#pv-colors .active').dataset.vrColor === 'oak', null, { timeout: 30000 });
    assert.strictEqual(await page.evaluate(() => document.querySelector('#swatches .active').dataset.color), 'oak', 'the editor\'s own swatch');
    // the room follows at once: same scale, the piece changes
    await tab(page, 'room');
    const p45 = await page.evaluate(() => document.querySelector('#vr-room-box [data-rd="piece"]').dataset.cm);
    const k45 = await page.evaluate(() => document.querySelector('#vr-room-box svg').dataset.k);
    await page.click('#pv-sizes [data-vr-size="30x40"]');
    await page.waitForFunction(() => window.__editor.st.sizeId === '30x40');
    await page.waitForFunction(() => document.querySelector('#vr-room-box [data-rd="piece"]') && document.querySelector('#vr-room-box [data-rd="piece"]').dataset.cm === '30×40', null, { timeout: 15000 });
    assert.strictEqual(p45, '45×60');
    assert.strictEqual(await page.evaluate(() => document.querySelector('#vr-room-box svg').dataset.k), k45, 'the same scale');
    assert.match(await page.textContent('#vr-room-text'), /٣٠ × ٤٠ سم/);
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('the 440 ml mug: the room\'s name, its line, no size lines; 325 ml brings them back', { timeout: 180000 }, async () => {
  const ctx = await context({ lang: 'en', width: 360, height: 780, vr: { phone: true, ability: 'android', cameraBuilt: true } });
  try {
    const page = await editor(ctx, 'mug');
    await openWindow(page);
    await tab(page, '3d');
    assert.strictEqual((await page.textContent('#pv-ar')).trim(), W.en.btn, '325 ml on a phone that can: the camera\'s name');
    await page.click('#pv-sizes [data-vr-size="15oz"]');
    await page.waitForFunction(() => window.__editor.st.sizeId === '15oz');
    await page.waitForFunction(() => document.querySelector('#pv-sizes .active').dataset.vrSize === '15oz' && document.getElementById('pv-lines-wrap').hidden);
    await ready3d(page);
    assert.strictEqual((await page.textContent('#pv-ar')).trim(), W.en.btnRoom);
    assert.strictEqual(await page.isVisible('#pv-arline'), true);
    assert.strictEqual((await page.textContent('#pv-arline')).trim(), W.en.mug440cam);
    assert.strictEqual(await page.evaluate(() => document.querySelectorAll('#pv-3d .pv-3d-lines').length), 0, 'no size lines');
    // v4-mug440: «Auto-rotate» alone on its row, then the button and «Save image» side by side
    const rows = await page.evaluate(() => Object.fromEntries(['pv-spin-wrap', 'pv-ar', 'pv-download'].map((id) => [id, Math.round(document.getElementById(id).getBoundingClientRect().top)])));
    assert.strictEqual(rows['pv-ar'], rows['pv-download'], 'the button and «Save image» share a row');
    assert.ok(rows['pv-spin-wrap'] < rows['pv-ar'], 'the tick on the row above');
    await shot(page, 'mug440-3d-en-360');
    await page.click('#pv-ar');
    await page.waitForSelector('#vr-room-box svg[data-k]');
    assert.strictEqual((await page.textContent('#vr-room-text')).trim(), W.en.mug440, 'ar.mug440 alone, without ar.roomNote, and no ar.noAr');
    await tab(page, '3d');
    await page.click('#pv-sizes [data-vr-size="11oz"]');
    await page.waitForFunction(() => window.__editor.st.sizeId === '11oz' && !document.getElementById('pv-lines-wrap').hidden);
    await ready3d(page);
    assert.strictEqual((await page.textContent('#pv-ar')).trim(), W.en.btn, 'the camera\'s name comes back at once');
    assert.strictEqual(await page.isVisible('#pv-arline'), false);
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('the code card in the editor: «اعمل الكود», its messages, the code, back to «اعمل الكود» when the design changes', { timeout: 180000 }, async () => {
  const ctx = await context({ lang: 'en', width: 1366, height: 768 });
  try {
    const page = await editor(ctx, 'poster', { text: '' });
    let posts = 0;
    page.on('request', (r) => { if (r.method() === 'POST' && /\/api\/shares$/.test(r.url())) posts++; });
    await openWindow(page);
    await tab(page, 'room');
    await page.waitForSelector('#vr-qr-make');
    const square = await page.evaluate(() => document.querySelector('#vr-qr .ar-qr-empty').getBoundingClientRect().width);
    assert.strictEqual((await page.textContent('#vr-qr-make')).trim(), W.en.make);
    // nothing designed yet: msg.addFirst in the card, before any call
    await page.click('#vr-qr-make');
    await page.waitForSelector('#vr-qr .notice[role="alert"]');
    assert.strictEqual((await page.textContent('#vr-qr .notice')).trim(), W.en.addFirst);
    assert.strictEqual(posts, 0);
    await addText(page, 'Hello');
    // too many: the server's own words; no connection: msg.network
    await page.route('**/api/shares', (route) => (route.request().method() === 'POST' ? route.fulfill({ status: 429, contentType: 'application/json', body: JSON.stringify({ error: 'Too many tries. Wait a minute and try again.' }) }) : route.continue()));
    await page.click('#vr-qr-make');
    await page.waitForFunction(() => /Too many tries/.test((document.querySelector('#vr-qr .notice') || {}).textContent || ''));
    await page.unroute('**/api/shares');
    await page.route('**/api/shares', (route) => (route.request().method() === 'POST' ? route.abort() : route.continue()));
    await page.click('#vr-qr-make');
    await page.waitForFunction(() => /connection/i.test((document.querySelector('#vr-qr .notice') || {}).textContent || ''));
    await page.unroute('**/api/shares');
    // made: busy first (never dimmed), then the code
    await page.route('**/api/shares', async (route) => { await new Promise((r) => setTimeout(r, 400)); await route.continue(); });
    await page.click('#vr-qr-make');
    await page.waitForSelector('#vr-qr-make[aria-busy="true"]');
    assert.strictEqual(await page.evaluate(() => getComputedStyle(document.getElementById('vr-qr-make')).opacity), '1');
    await page.waitForSelector('#vr-qr .ar-qr-code[role="img"]', { timeout: 30000 });
    await page.unroute('**/api/shares');
    const code = await page.evaluate(() => {
      const el = document.querySelector('#vr-qr .ar-qr-code');
      const svg = el.querySelector('svg');
      const n = Number(svg.getAttribute('viewBox').split(' ')[2]);
      return { link: el.dataset.link, size: svg.getBoundingClientRect().width, n, named: document.getElementById(el.getAttribute('aria-labelledby')).textContent, ink: svg.querySelector('path').getAttribute('fill') };
    });
    assert.match(code.link, /\/editor\?share=[A-Za-z0-9_-]{12}&size=30x40&color=black&see=room&lang=en$/);
    assert.ok(code.size >= 192 + 8 * (code.size / code.n), `the code itself at least 192 px (${code.size})`);
    assert.strictEqual(code.size % code.n, 0, 'whole pixels per module');
    assert.strictEqual(Math.round(code.size), Math.round(square), 'the square was the code\'s size (no jump)');
    assert.strictEqual(code.ink, '#171a21');
    assert.match(code.named, /Scan with your phone/);
    // a size from the window: the same link, its address follows (no new save)
    const before = posts;
    await page.click('#pv-sizes [data-vr-size="45x60"]');
    await page.waitForFunction(() => { const el = document.querySelector('#vr-qr .ar-qr-code'); return el && /size=45x60/.test(el.dataset.link); }, null, { timeout: 30000 });
    const link45 = await page.evaluate(() => document.querySelector('#vr-qr .ar-qr-code').dataset.link);
    assert.strictEqual(link45.match(/share=([^&]+)/)[1], code.link.match(/share=([^&]+)/)[1], 'the same link');
    assert.strictEqual(posts, before, 'no new save for a size');
    await shot(page, 'code-en-1366');
    // the design changed: back to «اعمل الكود» (an old code never stays on screen for a new design)
    await addText(page, 'More');
    await tab(page, '3d');
    await tab(page, 'room');
    await page.waitForSelector('#vr-qr-make');
    assert.strictEqual(await page.evaluate(() => document.querySelectorAll('#vr-qr .ar-qr-code').length), 0);
    assert.deepStrictEqual(page.errors, []);
    // the link opens the copy on a phone, with its size and colour, and the window by itself on «في أوضة»
    const phone = await context({ lang: 'ar', width: 360, height: 780, vr: { phone: true } });
    try {
      const p2 = await phone.newPage();
      p2.errors = [];
      p2.on('pageerror', (e) => p2.errors.push(String(e)));
      await p2.goto(link45.replace(/^https?:\/\/[^/]+/, srv.base).replace('&lang=en', ''));
      await p2.waitForSelector('#pv:not([hidden]) [data-pv-tab="room"].active', { timeout: 30000 });
      const st = await p2.evaluate(() => ({ size: window.__editor.st.sizeId, color: window.__editor.st.colorId, objects: window.__editor.canvas.getObjects().length }));
      assert.deepStrictEqual(st, { size: '45x60', color: 'black', objects: 1 });
      await p2.waitForSelector('#vr-room-box svg[data-k]');
      assert.match(await p2.textContent('#vr-room-text'), /٤٥ × ٦٠ سم/);
      assert.deepStrictEqual(p2.errors, []);
    } finally {
      await phone.close();
    }
  } finally {
    await ctx.close();
  }
});

test('the link with the switch off: the copy opens, the window does not', { timeout: 120000 }, async () => {
  const on = await context();
  const off = await context({ off: true });
  try {
    const page = await editor(on, 'canvas');
    await openWindow(page);
    await tab(page, 'room');
    await page.click('#vr-qr-make');
    await page.waitForSelector('#vr-qr .ar-qr-code', { timeout: 30000 });
    const link = await page.evaluate(() => document.querySelector('#vr-qr .ar-qr-code').dataset.link);
    const p2 = await off.newPage();
    await p2.goto(link.replace(/^https?:\/\/[^/]+/, srv.base));
    await p2.waitForFunction(() => window.__editor && window.__editor.canvas.getObjects().length === 1, null, { timeout: 30000 });
    await p2.waitForTimeout(1500);
    assert.strictEqual(await p2.isVisible('#pv'), false);
  } finally {
    await on.close();
    await off.close();
  }
});

test('the in-app sheet (once the camera view exists): words, copy, «شوفه في أوضة», Escape and Back close it first', { timeout: 180000 }, async () => {
  const ctx = await context({ lang: 'ar', width: 360, height: 780, vr: { phone: true, inApp: true, cameraBuilt: true } });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: srv.base });
  try {
    const page = await editor(ctx, 'calligraphypanel', { text: '' });
    await openWindow(page);
    await tab(page, '3d');
    assert.strictEqual((await page.textContent('#pv-ar')).trim(), W.ar.btn, 'inside an app: the camera\'s name, opening the sheet');
    await page.click('#pv-ar');
    await page.waitForSelector('#vr-sheet');
    assert.strictEqual(await page.evaluate(() => document.activeElement.id), 'vr-sheet-title', 'focus on the title');
    assert.strictEqual((await page.textContent('#vr-sheet-title')).trim(), W.ar.inappAndroid);
    assert.strictEqual(await page.evaluate(() => document.querySelector('.vr-sheet-how bdi').textContent), 'Open in browser');
    assert.strictEqual(await page.evaluate(() => getComputedStyle(document.getElementById('vr-sheet')).zIndex > getComputedStyle(document.getElementById('pv')).zIndex), true, 'above the window');
    assert.strictEqual(await page.evaluate(() => !!document.querySelector('#vr-sheet-room svg') && document.querySelector('#vr-sheet-room span').textContent), W.ar.btnRoom, 'the cube and the words (v20)');
    await shot(page, 'sheet-ar-360');
    // nothing designed: msg.addFirst inside the sheet, no call
    await page.click('#vr-sheet-design');
    await page.waitForSelector('#vr-sheet-err:not([hidden])');
    assert.match(await page.textContent('#vr-sheet-err'), /ضيف كلام أو صورة أو شكل الأول/);
    // Escape closes the sheet only; focus back on the button
    await page.keyboard.press('Escape');
    assert.strictEqual(await page.$('#vr-sheet'), null);
    assert.strictEqual(await page.isVisible('#pv'), true, 'the window stays');
    assert.strictEqual(await page.evaluate(() => document.activeElement.id), 'pv-ar');
    // a design: «انسخ رابط تصميمك» saves the private link and copies it
    await addText(page, 'نور');
    await page.click('#pv-ar');
    await page.click('#vr-sheet-design');
    await page.waitForFunction(() => [...document.querySelectorAll('.toast')].some((x) => /الرابط اتنسخ/.test(x.textContent)), null, { timeout: 30000 });
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    assert.match(copied, /\/editor\?share=[A-Za-z0-9_-]{12}&size=40x80&color=walnut&see=room$/);
    // Back closes the sheet (one step), then the window
    await page.goBack();
    await page.waitForFunction(() => !document.getElementById('vr-sheet'));
    assert.strictEqual(await page.isVisible('#pv'), true);
    // «شوفه في أوضة» closes the sheet and opens the room
    await page.click('#pv-ar');
    await page.click('#vr-sheet-room');
    await page.waitForSelector('#vr-room-box svg[data-k]');
    assert.strictEqual(await page.$('#vr-sheet'), null);
    await page.keyboard.press('Escape');
    assert.strictEqual(await page.isVisible('#pv'), false, 'a second Escape closes the window');
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('«حفظ الصورة»: the room as a picture; the 3D with and without its size lines', { timeout: 180000 }, async () => {
  const ctx = await context({ lang: 'ar', width: 1366, height: 768 });
  try {
    const page = await editor(ctx, 'canvaswide');
    await openWindow(page);
    await tab(page, 'room');
    await page.waitForFunction(() => document.querySelector('#vr-room-box image[data-rd="piece"]'));
    const box = await page.evaluate(() => { const r = document.getElementById('vr-room-box').getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; });
    const save = async () => {
      const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#pv-download')]);
      const buf = require('fs').readFileSync(await dl.path());
      return { name: dl.suggestedFilename(), w: buf.readUInt32BE(16), h: buf.readUInt32BE(20), buf };
    };
    const room = await save();
    assert.strictEqual(room.name, 'canvaswide-room.png');
    assert.deepStrictEqual({ w: room.w, h: room.h }, { w: box.w * 2, h: box.h * 2 });
    await tab(page, '3d');
    await page.evaluate(() => document.getElementById('pv-3d').__pod3d.controls.autoRotate = false);
    await page.uncheck('#pv-spin');
    await page.waitForTimeout(500);
    const withLines = await save();
    await page.uncheck('#pv-lines');
    await page.waitForTimeout(300);
    const without = await save();
    assert.strictEqual(withLines.name, 'canvaswide-3d.png');
    assert.notStrictEqual(Buffer.compare(withLines.buf, without.buf), 0, 'the lines are in the saved picture');
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});
