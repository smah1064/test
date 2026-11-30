'use strict';

// QA #100, point 3, in the browser: «ارسم الكتاب كله تاني» on a book's job card asks first, in the page, with the
// number of paid images; closing the question draws nothing. Management only: the work team reads the progress
// («١٢ من ١٢ صفحة», it read «١٢ من ٠») and has no such button. The image service is a stand-in that counts its calls.
const test = require('node:test');
const assert = require('node:assert');
const http = require('http');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');

const ANSWERS = { name: 'Yousef', gender: 'boy', birthday: '2019-03-12', city: 'Cairo', father: 'Ahmed', mother: 'Mona', fruit: 'mango', animal: 'cat', friend: 'Omar' };
const plain = (s) => String(s || '').replace(/[‎‏⁦-⁩]/g, '').replace(/\s+/g, ' ').trim();

test('a book\'s job card: drawing the whole book again asks first with its cost; the work team has no such button', { timeout: 240000 }, async () => {
  let calls = 0;
  const mock = http.createServer((req, res) => {
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', async () => {
      calls += 1;
      const j = JSON.parse(body || '{}');
      const size = j.generationConfig && j.generationConfig.imageConfig && j.generationConfig.imageConfig.imageSize === '2K' ? 2048 : 768;
      const img = await sharp({ create: { width: size, height: size, channels: 3, background: '#ff8800' } }).png().toBuffer();
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ candidates: [{ content: { role: 'model', parts: [{ inlineData: { mimeType: 'image/png', data: img.toString('base64') } }] }, finishReason: 'STOP' }] }));
    });
  });
  await new Promise((r) => mock.listen(0, r));
  process.env.GEMINI_API_KEY = 'test-key';
  process.env.GEMINI_API_BASE = `http://127.0.0.1:${mock.address().port}`;
  const srv = await startServer({ requireApproval: false });
  const browser = await loadPlaywright().chromium.launch();
  try {
    const send = (method, url, body, headers = {}) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
    const owner = (await (await send('POST', '/api/admin/login', { password: 'secret' })).json()).token;
    const as = (t) => ({ Authorization: `Bearer ${t}` });
    const made = await (await send('POST', '/api/admin/staff', { name: 'Omar', username: 'omar', roles: ['operations'] }, as(owner))).json();
    assert.strictEqual((await send('POST', '/api/admin/setup', { token: new URL(made.setupLink, srv.base).searchParams.get('setup'), password: 'omar-long-password' })).status, 200);
    const face = `data:image/jpeg;base64,${(await sharp({ create: { width: 400, height: 500, channels: 3, background: '#d9a27e' } }).jpeg().toBuffer()).toString('base64')}`;
    const d = await (await send('POST', '/api/books/space-hero/designs', { answers: ANSWERS, face, aiConsent: true })).json();
    const o = await send('POST', '/api/orders', { customer: { name: 'Salma Adel', phone: '01055556666', governorate: 'cairo', city: 'Maadi', address: '3 Street 9' }, designIds: [d.id] });
    assert.strictEqual(o.status, 201, await o.clone().text());
    const itemId = (await o.json()).items[0].id;
    const drawn = async () => (await (await send('GET', '/api/admin/orders', undefined, as(owner))).json()).orders.flatMap((x) => x.items).find((it) => it.id === itemId).redraw;
    for (let i = 0; i < 200 && (await drawn()).status !== 'done'; i++) await new Promise((r) => setTimeout(r, 150));
    assert.strictEqual((await drawn()).status, 'done');

    const open = async (who) => {
      const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
      await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); } catch (e) { /* ignore */ } });
      const page = await ctx.newPage();
      page.errors = [];
      page.on('pageerror', (e) => page.errors.push(String(e)));
      page.on('dialog', (x) => { page.errors.push(`a browser box: ${x.message()}`); x.dismiss().catch(() => {}); });
      await page.goto(`${srv.base}/admin`);
      if (who === 'ops') await page.fill('#username', 'omar');
      await page.fill('#password', who === 'ops' ? 'omar-long-password' : 'secret');
      await page.click('#login button[type=submit]');
      await page.waitForSelector('#dash:not([hidden])');
      await goTab(page, 'queue');
      await page.waitForSelector('#tab-queue [data-toggle-item]', { timeout: 20000 });
      await page.click('#tab-queue [data-toggle-item]');
      await page.waitForSelector('#na-panel.na-panel-job');
      return { ctx, page };
    };
    // The work team: the progress with its pages, no button (nothing stayed as the preview).
    const ops = await open('ops');
    assert.match(plain(await ops.page.textContent('#na-panel.na-panel-job')), /الرسم بالذكاء الاصطناعي: خلص \(١٢ من ١٢ صفحة\)/);
    assert.strictEqual(await ops.page.locator('#na-panel [data-redraw]').count(), 0);
    assert.deepStrictEqual(ops.page.errors, []);
    await ops.ctx.close();
    // Management: asked first; closing the question draws nothing; «ارسمه تاني» draws the twelve pages.
    const { ctx, page } = await open('owner');
    const btn = page.locator('#na-panel [data-redraw]');
    assert.strictEqual(await btn.count(), 1);
    assert.strictEqual(plain(await btn.textContent()), 'ارسم الكتاب كله تاني');
    calls = 0;
    await btn.click();
    await page.waitForSelector('dialog.ask-form[open]');
    assert.strictEqual(plain(await page.textContent('dialog.ask-form h3')), 'نرسم كل صفحات الكتاب ده من جديد؟');
    assert.match(plain(await page.textContent('dialog.ask-form')), /صور مدفوعة هتترسم: ١٢، والغلاف معاهم\..*هيتطلب منه يوافق تاني قبل الطباعة/);
    await page.click('dialog.ask-form [data-ask-close]');
    await page.waitForSelector('dialog.ask-form', { state: 'detached' });
    await page.waitForTimeout(400);
    assert.strictEqual(calls, 0, 'closed: nothing drawn');
    assert.strictEqual((await drawn()).status, 'done');
    await page.locator('#na-panel [data-redraw]').click();
    await page.waitForSelector('dialog.ask-form[open]');
    await page.click('dialog.ask-form button[type=submit]');
    for (let i = 0; i < 200 && !(calls >= 12 && (await drawn()).status === 'done'); i++) await new Promise((r) => setTimeout(r, 150));
    assert.strictEqual(calls, 12);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally {
    await browser.close();
    await srv.close();
    delete process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_BASE;
    mock.close();
  }
});
