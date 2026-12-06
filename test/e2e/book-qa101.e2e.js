'use strict';

// QA #101, the kids' book for the parent, in the browser (Arabic at 360 px and 1366 px, English spot checks):
//  - a drawing our side couldn't make says so, with «جرّب تاني» (the same photo, no new upload); a photo the service
//    gave no picture for keeps today's words;
//  - the wait says what is happening and how long it can take, counts the time, and «إلغاء» stops it with the form as
//    it was and no book on screen;
//  - a refresh brings the made book back (no second paid drawing), with «ابدأ كتاب جديد»; a book ordered or gone
//    falls back to the empty form;
//  - the photo crop zooms to 8× and turns the photo a quarter turn;
//  - phones: a solid box behind the wait's words, 44 px things to tap, the "add the photo" message gone once it is
//    added, "JPG, PNG or WebP", Google named in the privacy line when the AI is ticked;
//  - the cart says a second approval is coming for an AI book; the order page doesn't tell the customer to edit a
//    book themselves.
// The image service is a stand-in on this machine (no paid call): it draws, says 429, gives no picture, or hangs.
const test = require('node:test');
const assert = require('node:assert');
const http = require('http');
const sharp = require('sharp');
const { loadPlaywright, startServer } = require('./helpers');

const ANSWERS = { name: 'Yousef', gender: 'boy', birthday: '2019-03-12', city: 'Cairo', father: 'Ahmed', mother: 'Mona', fruit: 'mango', animal: 'cat', friend: 'Omar' };
const CUSTOMER = { name: 'Salma Adel', phone: '01055556666', governorate: 'cairo', city: 'Maadi', address: '3 Street 9' };
const OPEN = Object.fromEntries(['designs', 'designsAll', 'orders', 'bookSaves', 'cartoon', 'cartoonAll', 'cover'].map((k) => [k, [{ max: 1e6, ms: 1000 }]]));
const plain = (s) => String(s || '').replace(/[‎‏⁦-⁩]/g, '').replace(/\s+/g, ' ').trim();

/** The stand-in image service: `mode` 'ok' draws, '429' is busy, 'none' gives no picture, 'hang' doesn't answer until release(). */
async function standIn() {
  const s = { mode: 'ok', calls: 0, held: [] };
  const busy = (res) => { res.statusCode = 429; res.end(JSON.stringify({ error: { code: 429, message: 'Resource exhausted', status: 'RESOURCE_EXHAUSTED' } })); };
  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', async () => {
      s.calls += 1;
      res.setHeader('Content-Type', 'application/json');
      if (s.mode === 'hang') return s.held.push(res);
      if (s.mode === '429') return busy(res);
      if (s.mode === 'none') return res.end(JSON.stringify({ candidates: [{ content: { role: 'model', parts: [] }, finishReason: 'IMAGE_SAFETY' }] }));
      const j = JSON.parse(body || '{}');
      const size = j.generationConfig && j.generationConfig.imageConfig && j.generationConfig.imageConfig.imageSize === '2K' ? 2048 : 768;
      const img = await sharp({ create: { width: size, height: size, channels: 3, background: '#ff8800' } }).png().toBuffer();
      res.end(JSON.stringify({ candidates: [{ content: { role: 'model', parts: [{ inlineData: { mimeType: 'image/png', data: img.toString('base64') } }] }, finishReason: 'STOP' }] }));
    });
  });
  await new Promise((r) => server.listen(0, r));
  process.env.GEMINI_API_KEY = 'test-key';
  process.env.GEMINI_API_BASE = `http://127.0.0.1:${server.address().port}`;
  s.release = () => { for (const res of s.held.splice(0)) busy(res); };
  s.close = () => {
    s.release();
    delete process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_BASE;
    if (server.closeAllConnections) server.closeAllConnections();
    server.close();
  };
  return s;
}

// One stand-in for the whole file: the site keeps its link to the image service once made (src/cartoon.js), so a
// second stand-in on another port would never be called.
let ai;
test.before(async () => { ai = await standIn(); });
test.after(() => ai.close());
const fresh = () => { ai.release(); Object.assign(ai, { mode: 'ok', calls: 0 }); };

/** A photo whose top half is red and bottom half blue (so a turn of it can be seen). */
// (Each call a photo of its own: the same photo again reuses its drawing, and no call reaches the stand-in.)
let photos = 0;
async function photo() {
  photos += 1;
  // (The page sends its own crop of the photo: the difference is in the middle of the picture, a slightly other blue.)
  const blue = `#1e3f${(0xd0 - photos * 6).toString(16)}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="750"><rect width="600" height="375" fill="#d32f2f"/><rect y="375" width="600" height="375" fill="${blue}"/></svg>`;
  return { name: 'child.jpg', mimeType: 'image/jpeg', buffer: await sharp(Buffer.from(svg)).jpeg({ quality: 92 }).toBuffer() };
}
async function context(browser, lang, viewport) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, serviceWorkers: 'block' });
  await ctx.addInitScript((l) => { try { if (!localStorage.getItem('pod-lang')) localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  return ctx;
}
async function openBook(ctx, base) {
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('dialog', (d) => { page.errors.push(`a browser box: ${d.message()}`); d.dismiss().catch(() => {}); });
  // What the page sends to make or change a book.
  page.saves = [];
  page.on('request', (r) => {
    if (r.method() === 'POST' && /\/api\/books\/space-hero\/designs$/.test(r.url())) page.saves.push({ method: 'POST', body: JSON.parse(r.postData()) });
    if (r.method() === 'PUT' && /\/api\/books\/designs\//.test(r.url())) page.saves.push({ method: 'PUT', body: JSON.parse(r.postData()) });
  });
  await page.goto(`${base}/book?b=space-hero`);
  await page.waitForSelector('#bk:not([hidden]) #bk-questions [data-q="name"]');
  return page;
}
async function fillAnswers(page) {
  for (const id of ['name', 'city', 'father', 'mother', 'friend']) await page.fill(`#q-${id}`, ANSWERS[id]);
  await page.fill('#q-birthday', ANSWERS.birthday);
  for (const id of ['gender', 'fruit', 'animal']) await page.click(`[data-q="${id}"][data-v="${ANSWERS[id]}"]`);
}
const toasts = (page) => page.$$eval('#toast-root .toast', (els) => els.map((el) => el.textContent));
const shown = (page, sel) => page.$eval(sel, (el) => !el.hidden && el.getClientRects().length > 0);
const heightOf = (page, sel) => page.$eval(sel, (el) => Math.round(el.getBoundingClientRect().height));
const widthOf = (page, sel) => page.$eval(sel, (el) => Math.round(el.getBoundingClientRect().width));
const remembered = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('pod-book-space-hero') || '{}'));
const noSideScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
const bookMade = (page) => page.waitForFunction(() => document.querySelector('#busy').hidden && !document.querySelector('#bk-add').disabled, null, { timeout: 60000 });
/** The colour at a point of the crop picture: 'red', 'blue' or the numbers. */
const cropColour = (page, x, y) => page.$eval('#bk-canvas', (cv, at) => {
  const [r, g, b] = cv.getContext('2d').getImageData(at.x, at.y, 1, 1).data;
  return r > 150 && b < 110 ? 'red' : b > 150 && r < 110 ? 'blue' : `${r},${g},${b}`;
}, { x, y });
async function faceColour(dataUrl, x, y) {
  const { data, info } = await sharp(Buffer.from(dataUrl.split(',')[1], 'base64')).raw().toBuffer({ resolveWithObject: true });
  const i = (y * info.width + x) * info.channels;
  return data[i] > 150 && data[i + 2] < 110 ? 'red' : data[i + 2] > 150 && data[i] < 110 ? 'blue' : `${data[i]},${data[i + 1]},${data[i + 2]}`;
}

test('kids book on a phone (Arabic, 360 px): the drawing not made says why, with «جرّب تاني»; a refresh brings the book back; the crop turns and zooms to 8×', { timeout: 300000 }, async () => {
  fresh();
  const srv = await startServer({ limits: OPEN });
  const browser = await loadPlaywright().chromium.launch();
  try {
    const send = (method, url, body, headers = {}) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
    const ctx = await context(browser, 'ar', { width: 360, height: 740 });
    const page = await openBook(ctx, srv.base);

    // Things to tap are at least 44 px.
    for (const sel of ['#q-name', '#q-city', '#q-birthday', '#bk-photo-empty label[for="bk-file"]', '#bk-prev', '#bk-next']) assert.ok(await heightOf(page, sel) >= 44, `${sel}: ${await heightOf(page, sel)} px`);
    for (const sel of ['#bk-prev', '#bk-next']) assert.ok(await widthOf(page, sel) >= 44, sel);

    // The privacy line: Google is named once the AI drawing is ticked; what it says about deleting stays.
    const DELETES = 'صورة طفلك بتُستخدم لطباعة الكتاب ده بس، وبتتمسح تلقائيًا بعد ٣٠ يوم من شحن الكتاب (أو بعد ٧ أيام لو ما طلبتش).';
    assert.strictEqual(plain(await page.textContent('#bk-privacy')), DELETES);
    await page.check('#bk-ai-ok');
    assert.strictEqual(plain(await page.textContent('#bk-privacy')), `عشان اخترت الرسم بالذكاء الاصطناعي، صورة طفلك بتتبعت لخدمة الصور بتاعة Google عشان تترسم. ${DELETES}`);

    // "Add your child's photo" goes once the photo is added; a file that isn't a photo: JPG, PNG or WebP.
    await fillAnswers(page);
    await page.click('#bk-make');
    assert.deepStrictEqual(await toasts(page), ['من فضلك ضيف صورة الطفل']);
    await page.setInputFiles('#bk-file', { name: 'moving.gif', mimeType: 'image/gif', buffer: Buffer.from('GIF89a') });
    assert.deepStrictEqual(await toasts(page), ['من فضلك اختار صورة JPG أو PNG أو WebP.']);
    await page.click('#bk-make');
    assert.deepStrictEqual(await toasts(page), ['من فضلك ضيف صورة الطفل']);
    await page.setInputFiles('#bk-file', await photo());
    await page.waitForSelector('#bk-crop:not([hidden])');
    assert.deepStrictEqual(await toasts(page), [], 'the message about the photo went with the photo added');

    // The crop: zoom goes to 8× (the "may print blurry" note says so when it is too much), and the photo turns.
    assert.strictEqual(await page.getAttribute('#bk-zoom', 'max'), '8');
    await page.$eval('#bk-zoom', (el) => { el.value = '8'; el.dispatchEvent(new Event('input', { bubbles: true })); });
    assert.strictEqual(await page.inputValue('#bk-zoom'), '8');
    await page.waitForSelector('#bk-lowres:not([hidden])');
    await page.$eval('#bk-zoom', (el) => { el.value = '2'; el.dispatchEvent(new Event('input', { bubbles: true })); });
    await page.waitForSelector('#bk-lowres', { state: 'hidden' });
    for (const sel of ['#bk-rotate', '.bk-crop-tools label[for="bk-file"]']) assert.ok(await heightOf(page, sel) >= 44, sel);
    assert.ok(await widthOf(page, '#bk-rotate') >= 44);
    assert.strictEqual(await page.getAttribute('#bk-rotate', 'aria-label'), 'لفّ الصورة');
    // Red above, blue below; a quarter turn to the right: red on the right, blue on the left.
    assert.deepStrictEqual([await cropColour(page, 300, 200), await cropColour(page, 300, 520)], ['red', 'blue']);
    await page.click('#bk-rotate');
    assert.deepStrictEqual([await cropColour(page, 400, 300), await cropColour(page, 120, 300)], ['red', 'blue']);
    assert.ok(await noSideScroll(page), 'no sideways scroll with the crop open');

    // The drawing service is busy (429): the book is made with the photo, and the page says it can be tried again.
    ai.mode = '429';
    await page.click('#bk-make');
    await bookMade(page);
    assert.strictEqual(page.saves.length, 1);
    // (What was sent is the photo as turned.)
    assert.deepStrictEqual([await faceColour(page.saves[0].body.face, 700, 450), await faceColour(page.saves[0].body.face, 20, 450)], ['red', 'blue']);
    assert.strictEqual(page.saves[0].body.aiConsent, true);
    assert.strictEqual(await shown(page, '#bk-cartoon'), true);
    assert.strictEqual(plain(await page.textContent('#bk-cartoon-text')), 'الرسم مش متاح دلوقتي، فالمعاينة بالصورة. جرّب كمان شوية.');
    assert.strictEqual(await shown(page, '#bk-cartoon-retry'), true);
    assert.strictEqual(plain(await page.textContent('#bk-cartoon-retry')), 'جرّب تاني');
    assert.ok(await heightOf(page, '#bk-cartoon-retry') >= 44);
    assert.deepStrictEqual(await toasts(page), [], 'said under the page, not in a message that goes');
    assert.match(await page.getAttribute('#bk-img', 'src'), /\/api\/books\/designs\/[0-9a-f-]{36}\/pages\/0\.jpg/, 'the book itself is shown');
    assert.strictEqual(await page.isDisabled('#bk-add'), false, 'and can be ordered');
    assert.ok(await noSideScroll(page));
    const id = (await remembered(page)).design.id;

    // «جرّب تاني»: saved again with the same photo (no new upload), and the drawing is made.
    ai.mode = 'ok';
    ai.calls = 0;
    await page.click('#bk-cartoon-retry');
    await page.waitForSelector('#bk-cartoon', { state: 'hidden', timeout: 60000 });
    await bookMade(page);
    assert.strictEqual(page.saves.length, 2);
    assert.strictEqual(page.saves[1].method, 'PUT');
    assert.strictEqual('face' in page.saves[1].body, false, 'no new upload');
    assert.ok(ai.calls >= 1, 'drawn this time');

    // A refresh: the same book is back, with its photo, and nothing is drawn or made again.
    ai.calls = 0;
    await page.reload();
    await page.waitForSelector('#bk:not([hidden]) #bk-questions [data-q="name"]');
    assert.strictEqual(await page.isDisabled('#bk-add'), false);
    assert.strictEqual(await page.isDisabled('#bk-make'), true);
    assert.strictEqual(plain(await page.textContent('#bk-make')), 'الكتاب محدّث ✓');
    assert.match(await page.getAttribute('#bk-img', 'src'), new RegExp(`/api/books/designs/${id}/pages/0\\.jpg`));
    assert.strictEqual(await page.inputValue('#q-name'), 'Yousef');
    assert.strictEqual(await page.isChecked('#bk-ai-ok'), true);
    assert.strictEqual(await shown(page, '#bk-photo-saved'), true);
    assert.strictEqual(await shown(page, '#bk-cartoon'), false);
    assert.strictEqual(plain(await page.textContent('#bk-again')), 'ده الكتاب اللي عملته قبل كده على الجهاز ده. ابدأ كتاب جديد');
    assert.ok(await heightOf(page, '#bk-new') >= 44);
    assert.strictEqual(page.saves.length, 2, 'nothing made again');
    assert.strictEqual(ai.calls, 0, 'no second paid drawing');
    assert.ok(await noSideScroll(page));

    // Typed after the book was made, then a refresh: what was typed stays, and «حدّث الكتاب» saves it.
    await page.fill('#q-name', 'Omar');
    await page.reload();
    await page.waitForSelector('#bk:not([hidden]) #bk-questions [data-q="name"]');
    assert.strictEqual(await page.inputValue('#q-name'), 'Omar');
    assert.strictEqual(plain(await page.textContent('#bk-make')), 'حدّث الكتاب');
    assert.strictEqual(await page.isDisabled('#bk-make'), false);
    await page.click('#bk-make');
    await bookMade(page);
    assert.strictEqual(page.saves[2].method, 'PUT');
    assert.strictEqual(page.saves[2].body.answers.name, 'Omar');

    // «ابدأ كتاب جديد» asks first; then the form is a new book's (the answers stay, a photo is needed), also after a refresh.
    await page.click('#bk-new');
    await page.waitForSelector('dialog.pod-ask[open]');
    assert.strictEqual(plain(await page.textContent('dialog.pod-ask h2')), 'تبدأ كتاب جديد؟');
    assert.strictEqual(plain(await page.textContent('dialog.pod-ask p')), 'الكتاب اللي قدامك مش هيتحفظ. إجاباتك هتفضل، وهتضيف صورة من جديد.');
    assert.strictEqual(plain(await page.textContent('dialog.pod-ask [data-ask-yes]')), 'ابدأ كتاب جديد');
    await page.click('dialog.pod-ask [data-ask-no]');
    assert.strictEqual(await page.isDisabled('#bk-add'), false, 'closed: the book stays');
    await page.click('#bk-new');
    await page.click('dialog.pod-ask [data-ask-yes]');
    await page.waitForFunction(() => document.querySelector('#bk-add').disabled);
    assert.strictEqual(plain(await page.textContent('#bk-make')), 'اعرض كتابي');
    assert.strictEqual(await shown(page, '#bk-photo-empty'), true);
    assert.strictEqual(await shown(page, '#bk-again'), false);
    assert.strictEqual(await page.inputValue('#q-name'), 'Omar');
    assert.match(await page.getAttribute('#bk-img', 'src'), /\/sample\/0\.jpg/);
    assert.strictEqual((await remembered(page)).design, undefined);
    await page.reload();
    await page.waitForSelector('#bk:not([hidden]) #bk-questions [data-q="name"]');
    assert.strictEqual(await page.isDisabled('#bk-add'), true);

    // The service gives no picture for this photo: today's words, and no «جرّب تاني».
    ai.mode = 'none';
    await page.setInputFiles('#bk-file', await photo());
    await page.waitForSelector('#bk-crop:not([hidden])');
    await page.click('#bk-make');
    await bookMade(page);
    assert.strictEqual(plain(await page.textContent('#bk-cartoon-text')), 'ما قدرناش نرسم الكرتون المرة دي، فالمعاينة بالصورة. جرّب صورة تانية واضحة والوش للكاميرا.');
    assert.strictEqual(await shown(page, '#bk-cartoon-retry'), false);
    // (A new photo chosen: the note about the old one goes.)
    await page.setInputFiles('#bk-file', await photo());
    await page.waitForSelector('#bk-crop:not([hidden])');
    assert.strictEqual(await shown(page, '#bk-cartoon'), false);

    // That book ordered (from another place): a refresh is quietly the empty form, the answers kept.
    // (Made without the drawing, so nothing is drawn after the order while this test ends.)
    await page.uncheck('#bk-ai-ok');
    await page.click('#bk-make');
    await bookMade(page);
    const mine = (await remembered(page)).design;
    const proof = await (await send('GET', `/api/designs/${mine.id}/proof`)).json();
    const q = await (await send('POST', '/api/cart/quote', { designIds: [mine.id] })).json();
    const ordered = await send('POST', '/api/orders', { customer: CUSTOMER, designIds: [mine.id], expectedTotal: q.total, approvals: { [mine.id]: { proofHash: proof.proofHash } } });
    assert.strictEqual(ordered.status, 201, await ordered.clone().text());
    await page.reload();
    await page.waitForSelector('#bk:not([hidden]) #bk-questions [data-q="name"]');
    assert.strictEqual(await page.isDisabled('#bk-add'), true);
    assert.strictEqual(plain(await page.textContent('#bk-make')), 'اعرض كتابي');
    assert.strictEqual(await page.inputValue('#q-name'), 'Omar');
    assert.deepStrictEqual(await toasts(page), []);
    assert.strictEqual((await remembered(page)).design, undefined, 'forgotten');
    // A book that is no longer there: the same.
    await page.evaluate(() => {
      const k = 'pod-book-space-hero';
      localStorage.setItem(k, JSON.stringify({ ...JSON.parse(localStorage.getItem(k)), design: { id: '11111111-2222-4333-8444-555555555555', editToken: 'a'.repeat(48) } }));
    });
    await page.reload();
    await page.waitForSelector('#bk:not([hidden]) #bk-questions [data-q="name"]');
    assert.strictEqual(await page.isDisabled('#bk-add'), true);
    assert.deepStrictEqual(await toasts(page), []);
    assert.strictEqual((await remembered(page)).design, undefined);
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await browser.close();
    await srv.close();
  }
});

test('kids book (Arabic 1366 px, English): the wait says what is happening and counts the time; «إلغاء» stops it with the form as it was and no book on screen', { timeout: 300000 }, async () => {
  fresh();
  const srv = await startServer({ limits: OPEN });
  const browser = await loadPlaywright().chromium.launch();
  try {
    const ctx = await context(browser, 'ar', { width: 1366, height: 900 });
    const page = await openBook(ctx, srv.base);
    await fillAnswers(page);
    await page.check('#bk-ai-ok');
    await page.setInputFiles('#bk-file', await photo());
    await page.waitForSelector('#bk-crop:not([hidden])');

    // The drawing service doesn't answer.
    ai.mode = 'hang';
    await page.click('#bk-make');
    await page.waitForSelector('#busy:not([hidden])');
    assert.strictEqual(plain(await page.textContent('#busy-text')), 'بنرسم طفلك على الغلاف…');
    assert.strictEqual(plain(await page.textContent('#busy-note')), 'ده بياخد في العادي حوالي نص دقيقة، وساعات دقيقتين أو تلاتة. خلّي الصفحة مفتوحة.');
    assert.doesNotMatch(await page.textContent('#busy'), /30|٣٠/, 'no "about 30 seconds"');
    const first = plain(await page.textContent('#busy-time'));
    assert.match(first, /^الوقت لحد دلوقتي: ٠:٠[٠-٩]$/);
    await page.waitForFunction((was) => document.querySelector('#busy-time').textContent.replace(/\s+/g, ' ').trim() !== was, first, { timeout: 5000 });
    assert.match(plain(await page.textContent('#busy-time')), /^الوقت لحد دلوقتي: ٠:٠[١-٩]$/, 'the time counts up');
    // A solid box behind the words, on the screen, with «إلغاء» big enough to tap.
    const box = await page.$eval('.bk-busy-box', (el) => {
      const r = el.getBoundingClientRect();
      const inside = [...el.querySelectorAll('p, button')].filter((x) => !x.hidden).every((x) => { const q = x.getBoundingClientRect(); return q.left >= r.left && q.right <= r.right && q.top >= r.top && q.bottom <= r.bottom; });
      return { bg: getComputedStyle(el).backgroundColor, inside, onScreen: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight };
    });
    assert.deepStrictEqual(box, { bg: 'rgb(255, 255, 255)', inside: true, onScreen: true });
    assert.strictEqual(plain(await page.textContent('#busy-cancel')), 'إلغاء');
    assert.ok(await heightOf(page, '#busy-cancel') >= 44);
    // Enter pressed again on the button under it (QA 25 Nov) neither makes a second book nor cancels this one.
    await page.keyboard.press('Enter');
    await page.waitForTimeout(200);
    assert.strictEqual(await shown(page, '#busy'), true);
    assert.strictEqual(page.saves.length, 1);

    // «إلغاء»: the form is as it was and usable; no book is on screen or remembered.
    await page.click('#busy-cancel');
    await page.waitForSelector('#busy', { state: 'hidden' });
    assert.deepStrictEqual(await toasts(page), ['اتلغى. تقدر تغيّر أي حاجة وتجرّب تاني.']);
    assert.strictEqual(await page.isDisabled('#bk-add'), true, 'no book to add');
    assert.strictEqual(await page.isDisabled('#bk-make'), false);
    assert.strictEqual(plain(await page.textContent('#bk-make')), 'اعرض كتابي');
    assert.strictEqual(await shown(page, '#bk-crop'), true, 'the photo and its crop are still there');
    assert.strictEqual(await shown(page, '#bk-sample'), true, 'still the sample pages');
    assert.match(await page.getAttribute('#bk-img', 'src'), /\/sample\/0\.jpg/);
    assert.strictEqual(await shown(page, '#bk-again'), false);
    assert.strictEqual(await shown(page, '#bk-cartoon'), false);
    assert.strictEqual(await page.inputValue('#q-name'), 'Yousef');
    assert.strictEqual((await remembered(page)).design, undefined);
    ai.release();

    // Pressed again with the service working: the book is made from the same photo, no new upload asked for.
    ai.mode = 'ok';
    await page.click('#bk-make');
    await bookMade(page);
    assert.strictEqual(page.saves.length, 2);
    assert.strictEqual(page.saves[1].method, 'POST');
    assert.ok(page.saves[1].body.face);
    const id = (await remembered(page)).design.id;

    // A change of photo that hangs, stopped with Esc: the book made before is still the one shown, to be saved again.
    ai.mode = 'hang';
    await page.setInputFiles('#bk-file', await photo());
    await page.waitForSelector('#bk-crop:not([hidden])');
    await page.click('#bk-make');
    await page.waitForSelector('#busy:not([hidden])');
    await page.keyboard.press('Escape');
    await page.waitForSelector('#busy', { state: 'hidden' });
    assert.strictEqual(plain(await page.textContent('#bk-make')), 'حدّث الكتاب');
    assert.strictEqual(await page.isDisabled('#bk-make'), false);
    assert.strictEqual(await shown(page, '#bk-crop'), true);
    assert.match(await page.getAttribute('#bk-img', 'src'), new RegExp(`/api/books/designs/${id}/pages/0\\.jpg`));
    assert.strictEqual((await remembered(page)).design.id, id);
    assert.strictEqual((await remembered(page)).design.dirty, true);
    ai.release();
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();

    // English: the same wait, and the words for a drawing that can be tried again.
    const en = await openBook(await context(browser, 'en', { width: 1366, height: 900 }), srv.base);
    await en.clock.install(); // (the page's clock, to be moved two minutes on below)
    await fillAnswers(en);
    await en.check('#bk-ai-ok');
    assert.match(plain(await en.textContent('#bk-privacy')), /^Because you chose the AI drawing, your child's photo is sent to Google's image service to be drawn\. Your child's photo is used only to print this book and is deleted automatically 30 days after the book is shipped/);
    await en.setInputFiles('#bk-file', await photo());
    await en.waitForSelector('#bk-crop:not([hidden])');
    assert.strictEqual(await en.getAttribute('#bk-rotate', 'aria-label'), 'Turn the photo');
    ai.mode = 'hang';
    await en.click('#bk-make');
    await en.waitForSelector('#busy:not([hidden])');
    assert.strictEqual(plain(await en.textContent('#busy-text')), 'Drawing your child into the cover…');
    assert.strictEqual(plain(await en.textContent('#busy-note')), 'This usually takes about half a minute, and sometimes two or three minutes. Please keep this page open.');
    assert.match(plain(await en.textContent('#busy-time')), /^Time so far: 0:0\d$/);
    assert.strictEqual(plain(await en.textContent('#busy-cancel')), 'Cancel');
    // Two minutes on and still waiting: said, with what can be done.
    await en.clock.fastForward('02:05');
    await en.waitForFunction(() => /longer than usual/.test(document.querySelector('#busy-note').textContent), null, { timeout: 5000 });
    assert.strictEqual(plain(await en.textContent('#busy-note')), 'This is taking longer than usual. You can keep waiting, or cancel and try again in a little while.');
    assert.match(plain(await en.textContent('#busy-time')), /^Time so far: 2:0\d$/);
    await en.click('#busy-cancel');
    await en.waitForSelector('#busy', { state: 'hidden' });
    assert.deepStrictEqual(await toasts(en), ['Cancelled. You can change anything and try again.']);
    assert.strictEqual(await en.isDisabled('#bk-add'), true);
    ai.release();
    ai.mode = '429';
    // (Another photo: with the same one, the drawing the cancelled save still finished would be used again.)
    await en.setInputFiles('#bk-file', await photo());
    await en.waitForSelector('#bk-crop:not([hidden])');
    await en.click('#bk-make');
    await bookMade(en);
    assert.strictEqual(plain(await en.textContent('#bk-cartoon-text')), "Drawing isn't available right now, so the preview uses the photo. Try again in a little while.");
    assert.strictEqual(plain(await en.textContent('#bk-cartoon-retry')), 'Try again');
    await en.reload();
    await en.waitForSelector('#bk:not([hidden]) #bk-questions [data-q="name"]');
    assert.strictEqual(plain(await en.textContent('#bk-again')), 'This is the book you made earlier on this device. Start a new book');
    // (Still not drawn: after the refresh it can still be tried again.)
    assert.strictEqual(await shown(en, '#bk-cartoon-retry'), true);
    assert.deepStrictEqual(en.errors, []);
  } finally {
    // (The saves that were cancelled in the browser end on the site before it is closed.)
    ai.release();
    await new Promise((r) => setTimeout(r, 2000));
    await browser.close();
    await srv.close();
  }
});

test('an AI kids book: the cart says a second approval is coming; the order page says the team will get in touch, not "edit it yourself"', { timeout: 300000 }, async () => {
  fresh();
  const srv = await startServer({ limits: OPEN });
  const browser = await loadPlaywright().chromium.launch();
  try {
    const send = (method, url, body, headers = {}) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
    const face = `data:image/jpeg;base64,${(await photo()).buffer.toString('base64')}`;
    const make = async (aiConsent) => {
      const r = await send('POST', '/api/books/space-hero/designs', { answers: ANSWERS, face, aiConsent });
      assert.strictEqual(r.status, 201, await r.clone().text());
      return r.json();
    };
    const withAi = await make(true);
    const without = await make(false);
    // A cart line as the book page puts it there.
    const line = (d) => ({ designId: d.id, bookId: 'space-hero', editToken: d.editToken, productId: d.productId, productName: d.productName, colorName: d.color.name, sizeLabel: d.size.label, sides: d.sides.map((s) => s.name), price: d.price, previewUrl: d.previewUrl, addedAt: new Date().toISOString() });
    const cartWith = async (lines, lang, viewport) => {
      const ctx = await context(browser, lang, viewport);
      await ctx.addInitScript((v) => { try { if (!localStorage.getItem('pod-cart-v2')) localStorage.setItem('pod-cart-v2', v); } catch (e) { /* ignore */ } }, JSON.stringify(lines));
      const page = await ctx.newPage();
      page.errors = [];
      page.on('pageerror', (e) => page.errors.push(String(e)));
      // (Each book in the cart is asked about once, with its own key.)
      let asked = 0;
      page.on('response', (r) => { if (/\/api\/books\/designs\/[0-9a-f-]{36}$/.test(r.url())) asked += 1; });
      await page.goto(`${srv.base}/cart`);
      await page.waitForSelector('#proof-ok:not([hidden])', { timeout: 30000 });
      for (let i = 0; i < 100 && asked < lines.length; i++) await page.waitForTimeout(100);
      await page.waitForTimeout(300);
      assert.strictEqual(asked, lines.length);
      return page;
    };
    const NOTE = 'بعد الطلب هنرسم كل الصفحات بطفلك ونبعتلك تشوفها وتوافق قبل الطباعة.';
    // Without the AI drawing: nothing more to approve later, nothing said.
    const plainCart = await cartWith([line(without)], 'ar', { width: 1366, height: 900 });
    assert.strictEqual(await shown(plainCart, '#proof-ok-book'), false);
    assert.deepStrictEqual(plainCart.errors, []);
    // With it: said by the tick, on a phone and on a wide screen.
    for (const viewport of [{ width: 360, height: 740 }, { width: 1366, height: 900 }]) {
      const cart = await cartWith([line(withAi), line(without)], 'ar', viewport);
      assert.strictEqual(await shown(cart, '#proof-ok-book'), true, `${viewport.width} px`);
      assert.strictEqual(plain(await cart.textContent('#proof-ok-book')), NOTE);
      assert.ok(await cart.$eval('#proof-ok-book', (el) => { const r = el.getBoundingClientRect(); const b = document.querySelector('#proof-ok').getBoundingClientRect(); return r.left >= b.left - 1 && r.right <= b.right + 1 && r.height > 0; }), 'inside the box of the tick');
      assert.ok(await noSideScroll(cart));
      assert.deepStrictEqual(cart.errors, []);
      await cart.context().close();
    }
    const enCart = await cartWith([line(withAi)], 'en', { width: 1366, height: 900 });
    assert.strictEqual(plain(await enCart.textContent('#proof-ok-book')), 'After you order we draw every page with your child and send it to you to approve before printing.');

    // Ordered: every page is drawn, the customer is asked to approve again, and asks for a change.
    const proof = await (await send('GET', `/api/designs/${withAi.id}/proof`)).json();
    const q = await (await send('POST', '/api/cart/quote', { designIds: [withAi.id] })).json();
    const placed = await send('POST', '/api/orders', { customer: CUSTOMER, designIds: [withAi.id], expectedTotal: q.total, approvals: { [withAi.id]: { proofHash: proof.proofHash } } });
    assert.strictEqual(placed.status, 201, await placed.clone().text());
    const order = await placed.json();
    const itemNow = async () => (await (await send('GET', `/api/orders/${order.id}`, undefined, { 'x-order-key': order.key })).json()).items[0];
    for (let i = 0; i < 300 && (await itemNow()).status !== 'awaiting_approval'; i++) await new Promise((r) => setTimeout(r, 150));
    const waiting = await itemNow();
    assert.strictEqual(waiting.status, 'awaiting_approval');
    assert.strictEqual(waiting.kind, 'book');
    const token = new URL(waiting.proofUrl, srv.base).searchParams.get('t');
    const no = await send('POST', `/api/proofs/${token}`, { decision: 'reject', comment: 'The name is spelt Youssef' });
    assert.strictEqual(no.status, 200, await no.clone().text());

    const ctx = await context(browser, 'ar', { width: 360, height: 740 });
    const op = await ctx.newPage();
    op.errors = [];
    op.on('pageerror', (e) => op.errors.push(String(e)));
    await op.goto(`${srv.base}/order?id=${order.id}&k=${order.key}`);
    await op.waitForSelector('.track-hint');
    assert.strictEqual(plain(await op.textContent('.track-hint')), 'دلوقتي: محتاجين تعديل: شوف القطعة تحت. هنتواصل معاك ونعدّلها.');
    const state = plain(await op.textContent('.item-proof-state.changes_requested'));
    assert.match(state, /The name is spelt Youssef/);
    assert.match(state, /هنتواصل معاك ونعدّلها\./);
    assert.doesNotMatch(plain(await op.textContent('body')), /عدّلها بنفسك|عدّل التصميم وابعته تاني/);
    assert.ok(await noSideScroll(op));
    await op.click('[data-lang-toggle]');
    await op.waitForFunction(() => /A change is needed/.test(document.querySelector('.track-hint').textContent));
    assert.strictEqual(plain(await op.textContent('.track-hint')), 'Now: A change is needed: see the item below. We’ll get in touch and change it.');
    assert.match(plain(await op.textContent('.item-proof-state.changes_requested')), /We’ll get in touch and change it\./);
    assert.doesNotMatch(plain(await op.textContent('body')), /Edit it yourself/);
    assert.deepStrictEqual(op.errors, []);

    // The order page while the pages are being drawn. The site doesn't send the drawing's progress to the customer's
    // page yet (item.redraw), so it is added to its answer here: the page then says a second approval is coming.
    const soon = await ctx.newPage();
    soon.errors = [];
    soon.on('pageerror', (e) => soon.errors.push(String(e)));
    await soon.route(new RegExp(`/api/orders/${order.id}$`), async (route) => {
      const res = await route.fetch();
      const body = await res.json();
      Object.assign(body.items[0], { status: 'queued', proofUrl: null, redraw: { status: 'running' } });
      await route.fulfill({ response: res, json: body });
    });
    await soon.goto(`${srv.base}/order?id=${order.id}&k=${order.key}`);
    await soon.waitForSelector('.item-approved');
    assert.strictEqual(plain(await soon.textContent('.item-book-drawing')), 'After you order we draw every page with your child and send it to you to approve before printing.');
    assert.ok(await noSideScroll(soon));
    assert.deepStrictEqual(soon.errors, []);
  } finally {
    await browser.close();
    await srv.close();
  }
});
