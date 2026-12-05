// «شوفه في مكانك» (#323): designer B's window helpers — the «في أوضة» tab with the room (b-room.js) and, on computers,
// the QR panel (b-qr.js). Built on designer A's win-shared.js (used as it is).
const fs = require('fs');
const path = require('path');
const W = require('./win-shared');
const Q = require('./b-qr');
const ROOM_JS = fs.readFileSync(path.join(__dirname, 'b-room.js'), 'utf8');
const CSS = ['b-room.css', 'b-win.css', 'b-qr.css'].map((f) => fs.readFileSync(path.join(__dirname, f), 'utf8')).join('\n');
const FLAT = { poster: 'poster.png', canvas: 'canvas.png', canvaswide: 'canvaswide.png', calligraphypanel: 'calligraphypanel.png', prayermat: 'prayermat.png', mug: 'mug-design.png' };
const flatUrl = (product) => 'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, 'b-flat', FLAT[product])).toString('base64');
const ROOMS = { poster: ['living', 'bedroom'], canvas: ['living', 'bedroom'], canvaswide: ['living', 'bedroom'], calligraphypanel: ['living', 'bedroom'], prayermat: ['prayer'], mug: ['desk'] };
const QR_TITLE = { prayermat: 'ar.qr.titleFloor', mug: 'ar.qr.titleTable' };

async function inject(page) {
  await W.injectCss(page);
  const has = await page.evaluate(() => !!document.getElementById('b-css'));
  if (!has) {
    await page.addStyleTag({ content: CSS }).then((h) => h.evaluate((el) => { el.id = 'b-css'; }));
    await page.addScriptTag({ content: ROOM_JS });
  }
}

/** /design (or /product with the window copied in, see openProductWindow): opens the window on its first tab (no 3D wait). */
async function openDesign(page, url) {
  await page.goto(W.BASE + url, { waitUntil: 'networkidle' });
  await page.waitForSelector('#dp-preview:not([hidden])');
  await page.waitForTimeout(800);
  await page.click('#dp-preview');
  await page.waitForSelector('#pv:not([hidden])');
  await page.waitForTimeout(1500);
  await inject(page);
}
/** /product: no window today (C in the spec). The window's markup is copied from design.html (as the build will), opened. */
async function openProductWindow(page, url) {
  await page.goto(W.BASE + url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1200);
  const html = fs.readFileSync(path.join(__dirname, '../../../../../public/design.html'), 'utf8');
  const at = html.indexOf('<div class="pv-modal" id="pv"');
  const pv = html.slice(at, html.indexOf('<div class="pv-modal" id="size-ask"', at));
  await page.evaluate((pv) => {
    document.body.insertAdjacentHTML('beforeend', pv);
    const el = document.getElementById('pv');
    const L = document.documentElement.lang === 'ar';
    const tx = { 'pv.title': L ? 'معاينة حية' : 'Live preview', 'pv.realistic': L ? 'واقعية' : 'Realistic', 'pv.model': '', 'pv.3d': L ? 'ثلاثي الأبعاد' : '3D', 'pv.proof': L ? 'ألوان الطباعة' : 'Print colours', 'pv.spin': L ? 'دوران تلقائي' : 'Auto-turn', 'pv.download': L ? 'حفظ الصورة' : 'Save image' };
    el.querySelectorAll('[data-i18n]').forEach((n) => { if (tx[n.dataset.i18n] != null) n.textContent = tx[n.dataset.i18n]; });
    el.querySelector('#pv-close').setAttribute('aria-label', L ? 'إغلاق' : 'Close');
    el.hidden = false;
    document.body.style.overflow = 'hidden';
  }, pv);
  await inject(page);
}

/**
 * The «في أوضة» tab, open. o: { lang, product, size, colour, room, phone, noAr, qr (url or null), hint, order, buttonStyle, roomH }
 */
async function roomTab(page, o) {
  const { lang, product, size, colour, phone } = o;
  const room = o.room || ROOMS[product][0];
  await inject(page);
  await W.addRoomTab(page, { lang, active: true });
  await page.evaluate(({ rooms, room, w, phone, roomH, warm }) => {
    const pv = document.getElementById('pv');
    pv.classList.add('b-roomtab');
    pv.classList.toggle('b-warm', !!warm);
    if (roomH) pv.style.setProperty('--b-room-h', roomH + 'px');
    const body = document.getElementById('pv-body');
    [...body.children].forEach((c) => { c.style.display = 'none'; });
    // room chips: only when the product has two rooms (the poster family)
    const sides = document.getElementById('pv-sides');
    document.getElementById('pv-models').hidden = true;
    if (rooms.length > 1) {
      sides.innerHTML = rooms.map((r) => `<button type="button" class="side-tab ${r === room ? 'active' : ''}" aria-pressed="${r === room}">${w[r]}</button>`).join('');
      sides.hidden = false;
    } else sides.hidden = true;
  }, { rooms: ROOMS[product], room, phone, warm: !!o.warm, roomH: o.roomH, w: { living: W.t(lang, 'ar.room.living'), bedroom: W.t(lang, 'ar.room.bedroom'), prayer: W.t(lang, 'ar.room.prayer'), desk: W.t(lang, 'ar.room.desk') } });
  // the parts A draws: choices, colour note, footer (room mode: hint + «حفظ الصورة», plus /product's «اطلبه بالمقاس ده»)
  await W.addChoices(page, { product, size, colour, lang });
  await W.addColourNote(page, { lang, product });
  await W.addFooter(page, { lang, mode: 'room', button: o.button || null, buttonStyle: o.buttonStyle || 'primary', order: !!o.order, hint: o.hint });
  // the words under the drawing
  await page.evaluate(({ noAr, cap }) => {
    const box = document.createElement('div');
    box.className = 'b-room-text';
    box.id = 'b-room-text';
    box.innerHTML = (noAr ? `<p class="b-noar">${noAr}</p>` : '') + `<p class="b-cap">${cap}</p>`;
    document.getElementById('pv-body').after(box);
  }, { noAr: o.noAr ? W.t(lang, 'ar.noAr') : '', cap: o.capHtml });
  await page.waitForTimeout(200);
  // the drawing, sized to the view (and the QR card beside it on computers)
  const qrHtml = o.qr ? Q.panel({ lang, titleKey: QR_TITLE[product] || 'ar.qr.title', url: o.qr, state: o.qrState || 'ready' }) : '';
  await page.evaluate(({ args, qrHtml, flat }) => {
    const body = document.getElementById('pv-body');
    let v = document.getElementById('b-room-view');
    if (!v) { v = document.createElement('div'); v.id = 'b-room-view'; body.appendChild(v); }
    v.className = qrHtml ? 'has-qr' : '';
    v.innerHTML = '<div class="b-room-box"></div>' + qrHtml;
    const cs = getComputedStyle(v);
    const padX = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight), padY = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
    const qr = v.querySelector('.ar-qr');
    const w = Math.floor(v.clientWidth - padX - (qr ? qr.offsetWidth + 24 : 0));
    const h = Math.floor(v.clientHeight - padY);
    const box = v.querySelector('.b-room-box');
    box.style.width = w + 'px'; box.style.height = h + 'px';
    box.innerHTML = window.B_ROOM.bRoom({ ...args, width: w, height: h, flat });
  }, { args: { product, sizeId: size, room, lang, colour }, qrHtml, flat: flatUrl(product) });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
}

/** The caption html (ar.roomCaption) + ar.roomNote. */
function captionHtml({ product, size, room, lang }) {
  const R = require('./b-room');
  const cap = R.caption({ product, sizeId: size, room: room || ROOMS[product][0], lang });
  // ux-spec section 12 point 3: the 440 ml mug (not measured) shows ar.mug440 alone, without ar.roomNote
  if (product === 'mug' && size === '15oz') return cap;
  return cap + ' ' + W.t(lang, 'ar.roomNote');
}
module.exports = { inject, openDesign, openProductWindow, roomTab, captionHtml, ROOMS, flatUrl };
