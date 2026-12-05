// Dashboard Lot B (db-), #340: shoots the lot's 21 frames, one command:
//
//   cd /home/user/test && S=<the lot's scratch folder> && . $S/env.sh && DA_BASE=http://127.0.0.1:4705 DA_SCRATCH=$S \
//     NODE_PATH=/opt/node-tools/node_modules node docs/uiux/work/2026-12-05-finishes-letterheads-folders/mock/db-shoot.js
//   (… db-shoot.js d25 d27   shoots only those frames)
//
// Needs the lot's local copy running (bash mock/da-serve.sh <scratch folder> 4705; from nothing: bash mock/da-seed.sh …) and,
// for the four message frames, today's real messages in <scratch folder>/msg (bash mock/db-msg.sh <scratch folder> 4705, once).
// Every frame: today's page as the role sees it → the sample order's facts put into the page's own answers (da-lib.js) →
// the shared files and the lot's own (db.css, db-frames.js) → the new parts drawn over the page → the checks → the PNG.
const L = require('./da-lib.js');
const fs = L.fs, path = L.path;
const OWN = ['db.css', 'db-frames.js'];
const SPEC = path.join(L.HERE, '..', 'ux-spec-dashboard.md');
const A = { no: 1047, key: 'A', product: 'letterhead' };
const B = { no: 1042, key: 'B', product: 'folders' };
const name = (f, extra) => f.id + '-' + f.lang + '-' + f.w + (extra || '');

// ---------- the message frames (4.3) ----------
/** The spec's own blocks of section 4.3, in its order: item A (Arabic, English), item B (Arabic, English), a plan step (Arabic). */
function specBlocks() {
  const md = fs.readFileSync(SPEC, 'utf8');
  const part = md.slice(md.indexOf('### 4.3 '), md.indexOf('### 4.4 '));
  const blocks = [...part.matchAll(/```\n([\s\S]*?)\n```/g)].map((m) => m[1].split('\n'));
  if (blocks.length !== 5) throw new Error('section 4.3 of the spec should hold 5 blocks, found ' + blocks.length);
  return { 'A-ar': blocks[0], 'A-en': blocks[1], 'B-ar': blocks[2], 'B-en': blocks[3], 'S2-ar': blocks[4].slice(1) };   // (the step block's first line stands for today's stage line, which the real message already has)
}
async function shootMessage(browser, f) {
  const file = path.join(L.SCRATCH, 'msg', f.msg + '.txt');
  if (!fs.existsSync(file)) throw new Error('no real message at ' + file + ': run `bash mock/db-msg.sh <scratch folder> <port>` once');
  const ctx = await browser.newContext({ viewport: { width: f.w, height: 800 }, deviceScaleFactor: 2, locale: f.lang === 'ar' ? 'ar-EG' : 'en-US' });
  const page = await ctx.newPage();
  page.errors = []; page.bad = []; page.w = f.w;
  page.on('console', (m) => { if (m.type() === 'error') page.errors.push(m.text().slice(0, 200)); });
  page.on('pageerror', (e) => page.errors.push(String(e).slice(0, 200)));
  // a bare page on the local copy's own address (so the site's own font files load): the picture's own document, answered here
  await page.route('**/db-blank', (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: '<!doctype html><html lang="' + f.lang + '" dir="' + (f.lang === 'ar' ? 'rtl' : 'ltr') + '"><head><meta charset="utf-8"><title>db</title><link rel="stylesheet" href="/fonts/fonts.css"></head><body></body></html>' }));
  await page.goto(L.BASE + '/db-blank');
  await page.evaluate((l) => { window.POD = { lang: l }; }, f.lang);
  await L.inject(page, OWN);
  const said = await page.evaluate((o) => window.DB.message(o), { text: fs.readFileSync(file, 'utf8'), block: specBlocks()[f.msg], orderNo: f.it.no, key: f.it.key, step: f.step || null, time: f.lang === 'ar' ? '٣:٣٢ م' : '3:32 pm' });
  if (process.env.DB_SAY) console.log(said.join('\n'));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  const h = await page.evaluate(() => Math.ceil(document.body.getBoundingClientRect().height));
  await page.setViewportSize({ width: f.w, height: h });
  await L.save(page, name(f), { need: ['.db-wa-mark'] });
  await ctx.close();
}

// ---------- the frames ----------
const FRAMES = [
  // (a) the message to the maker
  { id: 'd15', lang: 'ar', w: 360, kind: 'message', it: A, msg: 'A-ar' },
  { id: 'd16', lang: 'en', w: 360, kind: 'message', it: A, msg: 'A-en' },
  { id: 'd17', lang: 'ar', w: 360, kind: 'message', it: B, msg: 'B-ar' },
  // drawn last: they depend on question M1 (a finish done at a second workshop), drawn as the spec recommends (rulings 7 and 9)
  { id: 'd23', lang: 'ar', w: 360, kind: 'message', it: A, msg: 'S2-ar', step: { n: 2, of: 2, passes: ['hotfoil-holo'] }, m1: true }
];

async function shoot(browser, f) {
  if (f.kind === 'message') return shootMessage(browser, f);
  throw new Error('no such kind: ' + f.kind);
}

(async () => {
  const want = process.argv.slice(2);
  const list = FRAMES.filter((f) => !want.length || want.includes(f.id));
  const browser = await L.chromium.launch();
  for (const f of list) {
    try { await shoot(browser, f); } catch (e) { console.log('FAIL ' + name(f) + '  ' + String(e.message || e).split('\n')[0]); process.exitCode = 1; }
  }
  await browser.close();
  if (L.failures()) { console.log(L.failures() + ' picture(s) did not pass the checks'); process.exitCode = 1; }
})();
