// Dashboard Lot B (db-), #340: shoots the lot's frames, one command (the seven key frames and the ones shot before the
// change of plan of 6 Dec; the four frames never drawn are marked `skip` and are shot only when named):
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
  await save(page, name(f), { need: ['.db-wa-mark'] });
  await ctx.close();
}

// ---------- the Review card (section 6) ----------
globalThis.window = globalThis;
require('./finish-words.js');
const FW = globalThis.FINISH_WORDS, D = L.D;
const quote = (s, lang) => (lang === 'en' ? '“' + s + '”' : '«' + s + '»');
/** Signed in on the local copy with its own password (env.sh): the answers the frames are built from. Read only. */
let adminT = null;
async function api(url) {
  if (!adminT) {
    const r = await fetch(L.BASE + '/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: process.env.ADMIN_PASSWORD }) });
    if (!r.ok) throw new Error('sign-in on the local copy: ' + r.status + ' (run `. <scratch folder>/env.sh` first)');
    adminT = (await r.json()).token;
  }
  const r = await fetch(L.BASE + url, { headers: { Authorization: 'Bearer ' + adminT, 'x-lang': 'ar' } });
  if (!r.ok) throw new Error(url + ': ' + r.status);
  return r.json();
}
/**
 * The «المراجعة» list as the server would send it once such an item stops there (question M2): today's own item and proof
 * (the local copy's real answers), with the state "waiting for our review", the new reason and, for #1047, the two warnings
 * the customer accepted (finish-data.js `accepted`). The local copy's own list is empty: today nothing stops these items.
 */
async function reviewList(lang) {
  const q = await api('/api/admin/queue');
  const all = ['waiting', 'printing', 'back'].flatMap((k) => q[k] || []);
  const pt = (n) => FW.t('gloss.pt.many', lang, { n: D.num(n, lang) });
  const items = [];
  for (const [no, productId] of [[1042, 'letterhead'], [1042, 'folders'], [1047, 'letterhead']]) {
    const it = all.find((x) => String(x.orderNumber).endsWith(String(no)) && x.productId === productId);
    if (!it) throw new Error('no item ' + no + ' ' + productId + ' on the local copy');
    const proof = await (await fetch(L.BASE + '/api/designs/' + it.designId + '/proof')).json();
    delete proof.color; delete proof.size;   // (the card then reads the item's own, where da-lib.js puts the sample order's facts)
    const sample = D.orders[no].items.find((x) => (x.design === 'folder' ? 'folders' : x.design) === productId);
    const accepted = sample.accepted || [];
    // the seal's word is 9 pt on the sheet and "best 10 pt or more" is a SAMPLE until the printer's quote (ruling 31 b, as f28)
    const checks = accepted.map((id) => (id === 'pf.finishCover'
      ? { id: 'finishCover', level: 'warn', side: 'front', params: { finish: D.passName('spotuv', lang) } }
      : { id: 'finishText', level: 'warn', side: 'front', params: { name: quote(D.t(D.letterhead.parts.find((p) => p.id === 'seal').label, lang), lang), pt: pt(9), finish: D.passName('hotfoil-holo', lang), min: pt(10) } }));
    const preflight = { status: checks.length ? 'warn' : 'pass', checks };
    items.push(Object.assign({}, it, { status: 'review', history: [{ status: 'review', at: it.orderedAt }], review: { needed: true, reasons: ['finish'].concat(checks.length ? ['accepted'] : []), status: 'pending', note: null },
      preflight, proof: Object.assign(proof, { preflight, review: { needed: true, reasons: [] } }), proofLink: null, reviseLink: null, filesMatchApproval: true, paid: true }));
  }
  return items;
}
/**
 * The checks, then the picture. One known line is left out at desk width: `.na-chip` is 36 px high there today (the
 * design-system check's own row for the two rows of chips: "36 px, 44 px at <= 999 px"); it is said in notes-db.md.
 */
let failed = 0;
async function save(page, nm, o = {}) {
  await page.waitForTimeout(200);
  const all = await L.check(page, o);
  const known = all.filter((x) => page.w >= 1000 && /^target under 40 px: \.na-chip.* \d+x36$/.test(x));
  const fails = all.filter((x) => known.indexOf(x) < 0);
  await L.save(page, nm, Object.assign({}, o, { skipCheck: true }));
  if (known.length) console.log('       (left out: ' + known.length + ' chips at 36 px, today\'s desk size)');
  if (fails.length) { failed++; console.log('  FAIL ' + nm + '\n       ' + fails.join('\n       ')); }
  return fails;
}
/** The whole open card in one picture: on a phone it fills the screen and scrolls in itself; at desk width it is in the page. */
async function fitReview(page, id) {
  if (page.w < 1000) {
    const need = await page.evaluate((id) => { const c = document.getElementById('rv-' + id); c.scrollTop = 0; return c.scrollHeight; }, id);
    await page.setViewportSize({ width: page.w, height: need });
    await page.waitForTimeout(200);
    return null;
  }
  for (let i = 0; i < 2; i++) {
    const h = await page.evaluate(() => Math.ceil(Math.max(document.documentElement.scrollHeight, document.body.scrollHeight)));
    await page.setViewportSize({ width: page.w, height: h });
    await page.waitForTimeout(200);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  return null;
}
async function shootReview(browser, f) {
  const items = await reviewList(f.lang);
  const page = await L.open(browser, { lang: f.lang, w: f.w, role: f.role, fake: (url) => (/^\/api\/admin\/review(\?|$)/.test(url) ? { items: JSON.parse(JSON.stringify(items)) } : undefined) });
  await L.inject(page, OWN);
  await page.evaluate(() => window.DB.words());
  await L.tab(page, 'review');
  await page.waitForSelector('#rv-list .rv-item');
  const rows = items.map((x) => ({ id: x.id, orderNo: Number(String(x.orderNumber).replace(/\D/g, '')), key: x.productId === 'folders' ? 'B' : 'A' }));
  if (f.kind === 'review-list') {
    await L.freeze(page);
    await page.evaluate((rows) => window.DB.reviewRows(rows), rows);
    const h = await page.evaluate(() => Math.ceil(document.documentElement.scrollHeight));
    await page.setViewportSize({ width: f.w, height: Math.max(h, 780) });
    await save(page, name(f), { need: ['#rv-list .pill.proc-tag[data-d]'] });
    return page.context().close();
  }
  const me = rows.find((r) => r.orderNo === f.it.no && r.key === f.it.key);
  await page.evaluate((id) => document.querySelector('[data-rv-toggle="' + id + '"]').click(), me.id);
  await page.waitForSelector('#rv-' + me.id + ' .rv-detail');
  await page.waitForTimeout(600);
  await L.freeze(page);
  await page.evaluate((rows) => window.DB.reviewRows(rows), rows);
  for (const st of f.states || [{}]) {
    await page.evaluate(([id, no, key, o]) => { document.querySelectorAll('#rv-' + id + ' .rv-detail [data-d]').forEach((x) => x.remove()); window.DB.review(id, no, key, o); }, [me.id, f.it.no, f.it.key, st.o || f.review || {}]);
    await page.waitForTimeout(300);
    if (st.only) {
      // one part of the card as a phone shows it: the passes box and the picture in view
      await page.setViewportSize({ width: f.w, height: 780 });
      await page.evaluate((sel) => { const c = document.querySelector('#rv-list .rv-item.is-open'); const x = c.querySelector(sel); c.scrollTop += x.getBoundingClientRect().top - c.querySelector('.rv-head').getBoundingClientRect().bottom - 10; }, st.only);
      await page.waitForTimeout(200);
    } else await fitReview(page, me.id);
    await save(page, name(f, st.as || ''), { need: ['.db-passes ol.pass-lines', '.db-fin .na-chips'] });
  }
  await page.context().close();
}

// ---------- the plan card, its editor, and the problem form (5, 10.1): today's real job card ----------
const OWN_JOB = ['da.css', 'da-frames.js', 'db.css', 'db-frames.js'];   // (da-: dashboard Lot A's own additions to the job card, linked, not copied)
const houses = () => L.seed().houses;
const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
/** Item A's plans (5.2; question M1): who does what in each step. Passes in the order of work. */
const PLANS = {
  two: [{ kind: 'paper', maker: 'alnour', passes: ['spotuv', 'raisedgloss', 'raisedfoil-gold', 'raisedfoil-silver'] }, { kind: 'finishes', maker: 'alsalam', passes: ['hotfoil-holo'] }],
  three: [{ kind: 'paper', maker: 'alnour', passes: ['spotuv', 'raisedgloss'] }, { kind: 'finishes', maker: 'alnour', passes: ['raisedfoil-gold', 'raisedfoil-silver'] }, { kind: 'finishes', maker: 'alsalam', passes: ['hotfoil-holo'] }]
};
const findItem = (json, it) => ['waiting', 'printing', 'back'].flatMap((k) => json[k] || []).find((x) => String(x.orderNumber).endsWith(String(it.no)) && x.productId === it.product);
const houseOf = (id, lang, state) => ({ state: state === 'back' ? 'back' : 'out', step: state === 'back' ? 'back' : 'sent', houseId: houses()[id], houseName: L.D.makers[id].name[lang === 'en' ? 0 : 1],
  at: new Date(Date.now() - 4 * 864e5).toISOString(), backAt: state === 'back' ? new Date().toISOString() : null, due: day(state === 'back' ? 0 : 3), needsSample: false });
/**
 * The item's answer with a plan in it (the local copy has no such plan; nothing is saved on it). f.plan: { steps: 'two' | 'three',
 * states: one a step: 'done' (back and checked) | 'back' (back, waiting for its check) | 'sent' | 'ready' | 'wait' }.
 * Today's own step kind stands in for «تشطيبات» (no such kind exists yet); the page's words for it are put in by DB.planCard.
 */
const withPlan = (f) => (url, json) => {
  if (!/\/api\/admin\/queue/.test(url)) return;
  const item = findItem(json, f.it);
  if (!item) return;
  const steps = PLANS[f.plan.steps];
  const sug = (item.planSuggest && item.planSuggest.parts && item.planSuggest.parts[0]) || {};
  const side = ((item.sides || [])[0] || {}).id || 'front';
  item.house = null;
  item.plan = {
    done: false,
    // (the part's words as dashboard Lot A's plan frames d22 and d60 say them: one pack of the sample order's 5,000)
    parts: [Object.assign({ id: 'A', lines: [{ key: 0, qty: 1 }], pieces: 1, show: [{ size: item.size, color: item.color, qty: 1 }], packText: { en: '1 pack (5,000 copies)', ar: 'باكو واحد (٥٬٠٠٠ نسخة)' } }, sug, { id: 'A' })],
    steps: steps.map((st, i) => ({ id: 's' + (i + 1), process: 'paper', sides: [side] })),
    jobs: steps.map((st, i) => {
      const s = f.plan.states[i];
      return { id: 's' + (i + 1) + ':A', step: 's' + (i + 1), part: 'A', done: s === 'done', canSend: s === 'ready', house: s === 'back' || s === 'sent' ? houseOf(st.maker, f.lang, s) : null,
        trips: s === 'done' ? [{ houseName: L.D.makers[st.maker].name[f.lang === 'en' ? 0 : 1] }] : [] };
    })
  };
  if (process.env.DB_SAY) console.log(JSON.stringify(item.planSuggest), JSON.stringify(item.sides));
};
/** The item back from its maker, waiting for its check (today's own state; as dashboard Lot A's frames d49 to d51). */
const backFrom = (f) => (url, json) => {
  if (!/\/api\/admin\/queue/.test(url)) return;
  const item = findItem(json, f.it);
  if (!item) return;
  item.house = houseOf('alnour', f.lang, 'back');
  json.waiting = (json.waiting || []).filter((x) => x !== item);
  json.back = [item].concat((json.back || []).filter((x) => x !== item));
};
/** #337's who-pays words for an item with no blank of ours (its own table: handoff-2-management.md), read from its file. */
function noBlankWords(lang) {
  const md = fs.readFileSync(path.join(L.HERE, '..', '..', '2026-12-05-remake-which-pieces', 'handoff-2-management.md'), 'utf8');
  const row = md.split('\n').find((l) => /^\| `house\.paysHouseNoBlank`/.test(l));
  if (!row) throw new Error('house.paysHouseNoBlank is not in #337\'s words table');
  const cells = row.split('|').map((c) => c.trim());
  return cells[lang === 'en' ? 2 : 3];
}
/** The dialog whole in one picture (the viewport grown until it does not scroll), or the true phone screen. */
async function fitDialog(page, sel, min) {
  for (let i = 0; i < 3; i++) {
    const need = await page.evaluate((sel) => { const g = document.querySelector(sel); g.scrollTop = 0; return Math.ceil(g.scrollHeight + (window.innerHeight - g.clientHeight)); }, sel);
    await page.setViewportSize({ width: page.w, height: Math.max(need, min || 0) });
    await page.waitForTimeout(150);
  }
}
async function shootJob(browser, f) {
  const patch = f.kind === 'problem' ? backFrom(f) : f.plan ? withPlan(f) : undefined;
  const page = await L.open(browser, { lang: f.lang, w: f.w, role: f.role, patch });
  const id = await L.openJob(page, f.it.no, f.it.product);
  await L.inject(page, OWN_JOB);
  await page.addStyleTag({ path: path.join(L.HERE, '..', '..', '2026-12-05-remake-which-pieces', 'mock', 'pieces-shared.css') });   // (#337's dialog rule, linked)
  await L.freeze(page);
  await page.evaluate(([no, key]) => window.DA.job(no, key, {}), [f.it.no, f.it.key]);
  if (f.plan) await page.evaluate((steps) => window.DB.planCard(steps), PLANS[f.plan.steps]);
  if (f.kind === 'plan') {
    await L.focusOn(page, '.plan-card');
    await save(page, name(f), { need: f.plan ? ['.plan-card .plan-step[data-d]'] : ['.plan-card [data-d]'] });
    return page.context().close();
  }
  if (f.kind === 'editor') {
    await page.evaluate(() => document.querySelector('#na-panel [data-plan-edit][data-plan-mode="edit"]').click());
    await page.waitForSelector('dialog.plan-dlg[open]');
    await page.evaluate((o) => window.DB.planEditor(o), f.editor);
    if (f.focus) {
      // the dashboard's ring on a pass chip (a real keyboard focus: Tab from the control before it)
      await page.evaluate((p) => { const x = document.querySelector('dialog.plan-dlg [data-db-pass][value="' + p + '"]'); const all = [...document.querySelectorAll('dialog.plan-dlg select, dialog.plan-dlg input, dialog.plan-dlg button')]; all[all.indexOf(x) - 1].focus(); }, f.focus);
      await page.keyboard.press('Tab');
    } else await page.evaluate(() => document.activeElement && document.activeElement.blur());
    await fitDialog(page, 'dialog.plan-dlg');
    await save(page, name(f), { need: ['dialog.plan-dlg .db-ed-passes label.check-chip'].concat(f.editor.left ? ['dialog.plan-dlg [data-pe-msg]:not([hidden])'] : []) });
    return page.context().close();
  }
  // the problem form
  if (f.plan) await page.evaluate(() => document.querySelector('#na-panel [data-plan-redo]').click());
  else await page.evaluate((id) => document.querySelector('#na-panel [data-redo][data-item="' + id + '"]').click(), id);
  await page.waitForSelector('dialog.ask-form[open]');
  await page.evaluate((o) => window.DB.problem(o), Object.assign({ orderNo: f.it.no, key: f.it.key, noBlank: noBlankWords(f.lang) }, f.problem));
  await fitDialog(page, 'dialog.ask-form', 640);
  await save(page, name(f), { need: ['dialog.ask-form fieldset.ask-checks label.check-chip'] });
  if (f.screen) {
    // the true screen of a small phone (640 px high): the dialog keeps to it and scrolls, its two buttons at its foot
    await page.setViewportSize({ width: page.w, height: 640 });
    await page.waitForTimeout(200);
    await save(page, name(f, '-screen'), {});
  }
  await page.context().close();
}

// ---------- the frames ----------
const FRAMES = [
  // (a) the message to the maker
  { id: 'd15', lang: 'ar', w: 360, kind: 'message', it: A, msg: 'A-ar' },
  { id: 'd16', lang: 'en', w: 360, kind: 'message', it: A, msg: 'A-en' },
  { id: 'd17', lang: 'ar', w: 360, kind: 'message', it: B, msg: 'B-ar' },
  // (c) the Review card
  { id: 'd24', lang: 'ar', w: 1366, role: 'ops', kind: 'review', it: A },
  { id: 'd25', lang: 'ar', w: 360, role: 'ops', kind: 'review', it: A },
  { id: 'd26', lang: 'en', w: 360, role: 'ops', kind: 'review', it: A },
  { id: 'd27', lang: 'ar', w: 360, role: 'ops', kind: 'review', it: A, states: [{ o: { view: 'only', which: 'hotfoil-holo', focus: true }, only: '.db-fin' }] },
  { id: 'd28', lang: 'ar', w: 360, role: 'ops', kind: 'review', it: B },
  { id: 'd29', lang: 'en', w: 1366, role: 'mgmt', kind: 'review', it: B },
  { id: 'd30', lang: 'ar', w: 360, role: 'ops', kind: 'review', it: A, states: [{ o: { state: 'loading' }, as: '-1-loading' }, { o: { state: 'failed' }, as: '-2-failed' }] },
  { id: 'd31', lang: 'ar', w: 360, role: 'ops', kind: 'review-list', it: A },
  // drawn last: they depend on question M1 (a finish done at a second workshop), drawn as the spec recommends (rulings 7 and 9)
  // (g) the problem form on #337's dialog
  { id: 'd52', lang: 'ar', w: 360, role: 'mgmt', kind: 'problem', it: A, problem: { on: ['raisedfoil-gold', 'cut'] }, screen: true },
  // drawn last: they depend on question M1 (a finish done at a second workshop), drawn as the spec recommends (rulings 7 and 9)
  { id: 'd18', lang: 'ar', w: 360, role: 'ops', kind: 'plan', it: A, m1: true },
  { id: 'd19', lang: 'ar', w: 1366, role: 'ops', kind: 'plan', it: A, plan: { steps: 'two', states: ['done', 'ready'] }, m1: true },
  { id: 'd20', lang: 'ar', w: 360, role: 'ops', kind: 'editor', it: A, plan: { steps: 'two', states: ['ready', 'wait'] }, m1: true,
    editor: { steps: [{ kind: 'paper', on: PLANS.two[0].passes, free: ['hotfoil-holo'] }, { kind: 'finishes', on: [], free: ['hotfoil-holo'] }], left: ['hotfoil-holo'] } },
  { id: 'd21', skip: true, lang: 'en', w: 360, role: 'ops', kind: 'editor', it: A, plan: { steps: 'two', states: ['ready', 'wait'] }, m1: true, focus: 'hotfoil-holo',
    editor: { steps: [{ kind: 'paper', on: PLANS.two[0].passes }, { kind: 'finishes', on: ['hotfoil-holo'] }] } },
  { id: 'd23', lang: 'ar', w: 360, kind: 'message', it: A, msg: 'S2-ar', step: { n: 2, of: 2, passes: ['hotfoil-holo'] }, m1: true },
  { id: 'd56', lang: 'ar', w: 360, role: 'ops', kind: 'plan', it: A, plan: { steps: 'two', states: ['done', 'ready'] }, m1: true },
  { id: 'd59', skip: true, lang: 'ar', w: 360, role: 'ops', kind: 'plan', it: A, plan: { steps: 'three', states: ['done', 'sent', 'wait'] }, m1: true },
  { id: 'd53', skip: true, lang: 'ar', w: 360, role: 'ops', kind: 'problem', it: A, plan: { steps: 'two', states: ['done', 'back'] }, m1: true,
    problem: { step: { n: 2, passes: ['hotfoil-holo'], print: false, last: true }, scope: 'all', error: true } },
  { id: 'd54', skip: true, lang: 'en', w: 360, role: 'ops', kind: 'problem', it: A, plan: { steps: 'two', states: ['done', 'back'] }, m1: true,
    problem: { step: { n: 2, passes: ['hotfoil-holo'], print: false, last: true }, scope: 'all', on: ['hotfoil-holo'] } }
];

async function shoot(browser, f) {
  if (f.kind === 'message') return shootMessage(browser, f);
  if (f.kind === 'review' || f.kind === 'review-list') return shootReview(browser, f);
  if (f.kind === 'plan' || f.kind === 'editor' || f.kind === 'problem') return shootJob(browser, f);
  throw new Error('no such kind: ' + f.kind);
}

(async () => {
  const want = process.argv.slice(2);
  const list = FRAMES.filter((f) => (want.length ? want.includes(f.id) : !f.skip));   // (skip: not drawn after the change of plan; never looked at)
  const browser = await L.chromium.launch();
  for (const f of list) {
    try { await shoot(browser, f); } catch (e) { console.log('FAIL ' + name(f) + '  ' + String(e.message || e).split('\n')[0]); process.exitCode = 1; }
  }
  await browser.close();
  if (failed + L.failures()) { console.log((failed + L.failures()) + ' picture(s) did not pass the checks'); process.exitCode = 1; }
})();
