'use strict';

// Rights requests and Private preview in the dashboard's new layout (the approved redesign, QA #67 stage 5:
// docs/uiux/admin-redesign-2026-11-29, money/README.md, section 4). What can be checked without a browser: the wording
// in both languages, no browser confirm / prompt / alert, a request's card drawn from hostile text, and the preview
// screen's questions (the switch, stopping, removing) answered in the page before anything is sent.
// The screens themselves are driven in test/e2e/admin-rights-s5.e2e.js and test/e2e/admin-preview-s5.e2e.js.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const read = (f) => fs.readFileSync(path.join(__dirname, '../public', f), 'utf8');
const RIGHTS = read('js/admin-rights.js');
const PREVIEW = read('js/admin-preview.js');
/** The strings one file adds, alone. */
function stringsOf(file) {
  const window = { POD_STRINGS: {} };
  vm.runInNewContext(read(file), { window });
  return window.POD_STRINGS;
}
const TK = stringsOf('js/i18n-admin-rights.js');
const PV = stringsOf('js/i18n-admin-preview.js');
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/** Code without its comments (a comment may name what the code no longer does). */
const code = (src) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

test('both screens: no browser confirm, prompt or alert; the questions are the in-page dialog', () => {
  for (const [name, src] of [['admin-rights.js', RIGHTS], ['admin-preview.js', PREVIEW]]) {
    assert.doesNotMatch(code(src), /\b(?:confirm|prompt|alert)\s*\(/, name);
  }
  assert.match(PREVIEW, /window\.AdminCoupons\.ask\(\{ cancel: t\('pv\.cancel'\), \.\.\.o \}\)/);
  // (The switch, stopping and removing each ask; letting someone in again and copying do not.)
  assert.strictEqual((code(PREVIEW).match(/await ask\(/g) || []).length, 3);
});

test('wording: both languages, the same placeholders, the house words', () => {
  for (const [name, S] of [['rights', TK], ['preview', PV]]) {
    for (const [k, pair] of Object.entries(S)) {
      const [en, ar] = pair;
      assert.ok(en && ar, `${name} ${k}: both languages`);
      assert.deepStrictEqual((en.match(/\{\w+\}/g) || []).sort(), (ar.match(/\{\w+\}/g) || []).sort(), k);
      assert.doesNotMatch(ar, /محل|المتجر|صاحب الموقع|الموظفين|سيتم|يمكنك|لا يوجد|الآن/, k);
      assert.doesNotMatch(en, /\b(?:owner|shop|store|staff)\b/i, k);
      // (No raised dot or long dash between parts; a raised dot next to a digit reads as a zero in Arabic.)
      assert.doesNotMatch(ar, /[·—]/, k);
      assert.doesNotMatch(en, /—/, k);
    }
  }
  // The words the approved design names.
  const ar = (S, k) => S[k][1];
  assert.deepStrictEqual(['open', 'done', 'all'].map((v) => ar(TK, 'tk.view.' + v)), ['مفتوحة', 'خلصت', 'الكل']);
  assert.deepStrictEqual(['tk.email', 'tk.call', 'tk.whatsapp', 'tk.openDesign', 'tk.markDone', 'tk.undo', 'tk.reopen'].map((k) => ar(TK, k)), ['إيميل', 'اتصال', 'واتساب', 'افتح التصميم في «تصميمات جاهزة»', 'علّم إنه خلص', 'تراجع', 'افتحه تاني']);
  assert.match(ar(TK, 'tk.helpNoLibrary'), /الإدارة هي اللي بتوقّف التصميم/);
  assert.match(ar(TK, 'tk.askMgmt'), /^لو معاه حق: اطلب من الإدارة توقّف التصميم أو تمسحه/);
  assert.deepStrictEqual(['pv.now', 'pv.stateOn', 'pv.stateOff', 'pv.add', 'pv.opened', 'pv.notOpened', 'pv.offTag'].map((k) => ar(PV, k)), ['الموقع دلوقتي', 'خاص: للمدعوين بس', 'مفتوح للكل', 'اعمل لينك دعوة', 'فتح اللينك', 'لسه ما فتحش اللينك', 'متوقف']);
  assert.deepStrictEqual(['pv.whatsapp', 'pv.copy', 'pv.turnOff', 'pv.remove'].map((k) => ar(PV, k)), ['واتساب', 'انسخ اللينك', 'وقّف الدخول', 'شيل']);
  for (const k of ['pv.meanOn', 'pv.askPrivateText']) assert.match(ar(PV, k), /الفريق/, `${k}: the team is «الفريق»`);
});

test('wording: every key a screen asks for exists, and every key of its file is used', () => {
  for (const [name, src, S, prefix] of [['rights', RIGHTS, TK, 'tk'], ['preview', PREVIEW, PV, 'pv']]) {
    const asked = new Set([...src.matchAll(new RegExp(`'(${prefix}\\.[\\w.]+)'`, 'g'))].map((m) => m[1]));
    // (Keys put together in the code: the plural forms, a chip's or a state's name, a refusal's code.)
    const built = (k) => /\.(one|two|few|many)$/.test(k) ? asked.has(k.replace(/\.\w+$/, '')) : src.includes(`'${k.replace(/[^.]+$/, '')}'`);
    for (const k of asked) assert.ok(S[k] || Object.keys(S).some((x) => x.startsWith(k + '.') || x.startsWith(k)), `${name}: ${k} has words`);
    for (const k of Object.keys(S)) assert.ok(asked.has(k) || built(k), `${name}: ${k} is used`);
  }
  // The preview screen's file never repeats a key of the site's own strings (the editor's live preview uses pv.* too).
  const window = {};
  vm.runInNewContext(read('js/i18n.js'), { window, document: { addEventListener() {} }, localStorage: { getItem: () => null } });
  assert.deepStrictEqual(Object.keys(PV).filter((k) => k in window.POD_STRINGS), []);
});

// ---------- Rights requests: a card, drawn on its own ----------
function rightsCtx({ library = true, lang = 'ar' } = {}) {
  const els = { 'tab-rights': { innerHTML: '', addEventListener() {}, contains: () => false, querySelector: () => null }, 'tk-count': { hidden: true, textContent: '', title: '' } };
  const t = (k, p) => (TK[k] ? TK[k][lang === 'ar' ? 1 : 0] : k).replace(/\{(\w+)\}/g, (_, x) => (p && p[x] != null ? p[x] : ''));
  const ctx = {
    document: { getElementById: (id) => els[id] || null, activeElement: null },
    URL,
    POD: { t, esc, lang, latinDigits: (s) => String(s), num: String, plural: (b, n) => t(`${b}.many`, { n }), sep: () => (lang === 'ar' ? '، ' : ' · '), date: () => 'WHEN', tr: (n) => (n && n[lang]) || '', toast() {} },
  };
  ctx.window = ctx;
  vm.runInNewContext(RIGHTS, ctx);
  return { ctx, els, library };
}
async function drawRights(takedowns, { library = true, lang = 'ar', designs = [] } = {}) {
  const { ctx, els } = rightsCtx({ library, lang });
  const asked = [];
  ctx.AdminRights.init({ library: () => library, api: async (url) => { asked.push(url); return url === '/api/admin/library' ? { designs } : { takedowns, open: takedowns.filter((x) => x.status !== 'done').length }; } });
  await ctx.AdminRights.show();
  return { html: els['tab-rights'].innerHTML, badge: els['tk-count'], asked, ctx, els };
}
const REQ = { id: 'r1', at: '2026-11-29T06:00:00Z', status: 'new', name: 'ليلى حسن', contact: 'laila@example.com / 0100 123 4567', owner: 'استوديو ليلى', link: 'ebda3.me/design?id=xm-trees', details: 'الرسمة دي من شغلي.' };

test('Rights requests: the purpose line, the chips, a card in the approved order, with real links', async () => {
  const { html, badge, asked } = await drawRights([REQ, { ...REQ, id: 'r2', status: 'done', doneAt: '2026-11-29T09:00:00Z', note: 'رديت عليها' }], { designs: [{ id: 'xm-trees', name: { ar: 'شجر', en: 'Trees' } }] });
  assert.match(html, /<p class="tk-lead">حد بيقول إن تصميم بيستخدم شغله أو اللوجو بتاعه من غير إذن\. راجع التصميم ورد عليه، وبعدين علّم الطلب إنه خلص\.<\/p>/);
  assert.deepStrictEqual([...html.matchAll(/data-tk-view="(\w+)">([^<]+)(?:<small>(\d+)<\/small>)?/g)].map((m) => m.slice(1, 4)), [['open', 'مفتوحة', '1'], ['done', 'خلصت', '1'], ['all', 'الكل', undefined]]);
  assert.match(html, /class="na-chip on" aria-pressed="true" data-tk-view="open"/);
  assert.deepStrictEqual([badge.hidden, badge.textContent], [false, '1']);
  // Under «مفتوحة»: the open one only.
  assert.deepStrictEqual([...html.matchAll(/id="tk-(\w+)"/g)].map((m) => m[1]), ['r1']);
  // What they wrote first, then the facts, the buttons, the note and the main button.
  const order = ['tk-head', 'tk-details', 'tk-facts', 'tk-acts', 'tk-decide', 'data-tk-msg'].map((x) => html.indexOf(x));
  assert.deepStrictEqual(order, order.slice().sort((a, b) => a - b), 'the parts in order');
  assert.ok(order.every((i) => i > 0));
  assert.deepStrictEqual([...html.matchAll(/<dt>([^<]+)<\/dt>/g)].map((m) => m[1]), ['صاحب الحق', 'الرابط', 'التواصل']);
  assert.deepStrictEqual([...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]), ['https://ebda3.me/design?id=xm-trees', 'mailto:laila@example.com', 'tel:+201001234567', 'https://wa.me/201001234567']);
  assert.match(html, /<button class="btn btn-sm tk-design" type="button" data-tk-design="xm-trees" title="شجر">افتح التصميم في «تصميمات جاهزة»<\/button>/);
  assert.match(html, /<input type="text" id="tk-note-r1" maxlength="1000" dir="auto" autocomplete="off" data-tk-note="r1" aria-label="ملاحظتك" placeholder="ملاحظتك \(الفريق بس اللي بيشوفها\)" value="">/);
  assert.match(html, /<button class="btn btn-primary" type="button" data-tk-status="done" data-tk-id="r1" ><svg[^>]*>.*?<\/svg><span>علّم إنه خلص<\/span><\/button>/);
  assert.doesNotMatch(html, /tk-mgmt/, 'Management needs no line about Management');
  assert.doesNotMatch(html, /<textarea/, 'the note is one line');
  assert.ok(asked.includes('/api/admin/library'));
});

test('Rights requests, Operations: no way into Ready designs, the line about Management, the designs are not asked for', async () => {
  const { html, asked } = await drawRights([REQ, { ...REQ, id: 'r3', link: 'POD-1043' }], { library: false, designs: [{ id: 'xm-trees', name: { ar: 'شجر' } }] });
  assert.match(html, /راجع الرابط ورد عليه؛ الإدارة هي اللي بتوقّف التصميم\./);
  assert.doesNotMatch(html, /data-tk-design/);
  assert.deepStrictEqual(asked, ['/api/admin/takedowns']);
  const cards = html.split('<article').slice(1);
  assert.strictEqual(cards.length, 2);
  assert.match(cards[0], /<p class="na-note tk-mgmt">لو معاه حق: اطلب من الإدارة توقّف التصميم أو تمسحه قبل ما تعلّم الطلب إنه خلص\.<\/p>\s*<div class="tk-decide">/);
  assert.doesNotMatch(cards[1], /tk-mgmt/, 'an order number is not a design of the site');
  assert.match(cards[1], /<dt>الرابط أو الطلب<\/dt><dd><bdi dir="auto" class="tk-text">POD-1043<\/bdi><\/dd>/);
});

test('Rights requests: what a requester typed is text, and only links built here are links', async () => {
  const evil = { id: 'r9', at: '2026-11-29T06:00:00Z', status: 'new', name: '<b onmouseover=x>Evil</b>', contact: '"><img src=x onerror=alert(1)> evil@example.com', owner: '<script>alert(1)</script>', link: 'javascript:alert(1)', details: '</div><iframe src="//evil.example"></iframe>', note: '" autofocus onfocus="alert(1)' };
  const { html } = await drawRights([evil, { ...evil, id: 'r8', link: 'https://example.com/design?id="><svg/onload=alert(1)>' }]);
  // (Every tag in the result is one the screen writes itself.)
  const tags = new Set([...html.matchAll(/<\/?([a-zA-Z][\w-]*)/g)].map((m) => m[1].toLowerCase()));
  assert.deepStrictEqual([...tags].filter((x) => !['p', 'div', 'button', 'small', 'article', 'span', 'b', 'bdi', 'dl', 'dt', 'dd', 'a', 'svg', 'rect', 'path', 'input'].includes(x)), []);
  // (Typed "onerror=" may stand in the words, escaped; never as an element or a link.)
  assert.doesNotMatch(html, /<(?:img|script|iframe)|javascript:alert\(1\)"/i);
  // (Typed attributes never close the one they are written in.)
  for (const m of html.matchAll(/<(?:a|input|button|article)\b[^>]*>/g)) assert.doesNotMatch(m[0].replace(/"[^"]*"/g, '""'), /\son(?:focus|load|error|mouseover)=|\sautofocus\b/i, m[0].slice(0, 80));
  const hrefs = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(hrefs.length >= 3);
  for (const h of hrefs) assert.match(h, /^(?:https?:\/\/|mailto:|tel:\+\d+$|https:\/\/wa\.me\/\d+$)/, h);
  assert.ok(hrefs.includes('mailto:evil@example.com'));
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.match(html, /<bdi dir="auto" class="tk-text">javascript:alert\(1\)<\/bdi>/, 'a script address is shown, never linked');
  assert.match(html, /value="&quot; autofocus onfocus=&quot;alert\(1\)"/);
});

test('Rights requests: empty states for no requests, none open, none under a chip', async () => {
  const none = await drawRights([]);
  assert.match(none.html, /<div class="na-empty tk-empty"><b>مفيش طلبات حقوق<\/b><span>لما حد يبعت طلب من صفحة «الحقوق وطلبات الإزالة» في الموقع هيظهر هنا\.<\/span><\/div>/);
  assert.strictEqual(none.badge.hidden, true);
  const handled = await drawRights([{ ...REQ, status: 'done', doneAt: '2026-11-29T09:00:00Z' }]);
  assert.match(handled.html, /<div class="na-empty tk-empty"><b>مفيش طلبات مفتوحة<\/b><span>كل الطلبات اتردّ عليها\.<\/span><\/div>/);
  assert.match(RIGHTS, /view === 'open' \? \['tk\.noOpen', 'tk\.noOpenText'\] : \['tk\.noneHere', ''\]/);
  // English.
  const en = await drawRights([REQ], { lang: 'en' });
  assert.match(en.html, /Someone says a design uses their work or logo without permission\. Check the design and reply, then mark the request handled\./);
  assert.deepStrictEqual([...en.html.matchAll(/<dt>([^<]+)<\/dt>/g)].map((m) => m[1]), ['Rights holder', 'Link', 'Contact']);
  assert.match(en.html, /<span>Mark handled<\/span>/);
});

// ---------- Private preview: drawn, and its questions answered, without a browser ----------
function previewCtx({ data, answers = [], lang = 'ar' }) {
  const handlers = {};
  const els = { 'tab-preview': { innerHTML: '', addEventListener: (type, fn) => { handlers[type] = fn; } }, 'pv-msg': { textContent: '', classList: { toggle() {} } } };
  const t = (k, p) => (PV[k] ? PV[k][lang === 'ar' ? 1 : 0] : k).replace(/\{(\w+)\}/g, (_, x) => (p && p[x] != null ? p[x] : ''));
  const calls = [];
  const asked = [];
  const toasts = [];
  const ctx = {
    document: { getElementById: (id) => els[id] || null, activeElement: null },
    navigator: { clipboard: { writeText: async () => {} } },
    POD: { t, esc, lang, num: String, sep: () => (lang === 'ar' ? '، ' : ' · '), plural: (b, n) => t(`${b}.${n === 1 ? 'one' : 'many'}`, { n }), toast: (text, type, action) => { toasts.push({ text, type, action }); } },
    AdminCoupons: { ask: async (o) => { asked.push(o); return answers.shift() || null; } },
    // (A browser box would be a fault: it throws here.)
    confirm: () => { throw new Error('confirm() called'); },
  };
  ctx.window = ctx;
  vm.runInNewContext(PREVIEW, ctx);
  let state = JSON.parse(JSON.stringify(data));
  ctx.AdminPreview.init({
    api: async (url, o = {}) => {
      calls.push([o.method || 'GET', url, o.body ? JSON.parse(o.body) : null]);
      const id = (url.match(/people\/(\w+)/) || [])[1];
      if (o.method === 'PUT') state.on = JSON.parse(o.body).on;
      if (o.method === 'PATCH') state.people.find((p) => p.id === id).off = JSON.parse(o.body).off;
      if (o.method === 'DELETE') state.people = state.people.filter((p) => p.id !== id);
      return JSON.parse(JSON.stringify(state));
    },
  });
  /** A click on something matching `sel`, inside the row of person `id` when given. */
  const click = (sel, id) => handlers.click({ target: { closest: (q) => (q === sel ? { dataset: { pvOff: sel === '[data-pv-off]' && !state.people.find((p) => p.id === id).off ? '1' : '' } } : q === '.pv-row' && id ? { dataset: { id } } : null) } });
  return { ctx, els, calls, asked, toasts, click, html: () => els['tab-preview'].innerHTML, writes: () => calls.filter((c) => c[0] !== 'GET') };
}
// (Stand-in values: the real codes are secrets and never written in a test.)
const MONA = { id: 'p1', name: 'منى', code: 'CODEONE1', link: 'https://site.example/?invite=CODEONE1', visits: 1, lastSeen: '2026-11-29T06:00:00Z', off: false };
const HEBA = { id: 'p2', name: 'هبة', code: 'CODETWO2', link: 'https://site.example/?invite=CODETWO2', visits: 0, lastSeen: null, off: true };
const KHALED = { id: 'p3', name: 'أستاذ <خالد>', code: 'CODETRI3', link: 'https://site.example/?invite=CODETRI3', visits: 0, lastSeen: null, off: false };

test('Private preview: the state in big letters, one line to invite, a row per person without the long link', async () => {
  const pv = previewCtx({ data: { on: true, people: [MONA, HEBA, KHALED] } });
  await pv.ctx.AdminPreview.show();
  const html = pv.html();
  assert.match(html, /<p class="pv-lead">الموقع خاص ولا مفتوح للكل، ومين المدعوين قبل الافتتاح\. كل مدعو له لينك باسمه\.<\/p>/);
  assert.match(html, /<span class="pv-state-l">الموقع دلوقتي<\/span>\s*<b class="pv-state-v">خاص: للمدعوين بس<\/b>\s*<small>المدعوين \(وإنت والفريق\) بس يقدروا يفتحوه\. أي حد تاني بيشوف صفحة «قريبًا»، وجوجل مش بيظهّره في البحث\.<\/small>/);
  assert.match(html, /<button class="btn" type="button" data-pv-switch>افتح الموقع للكل<\/button>/);
  assert.match(html, /<h2 class="na-h2 pv-h2">المدعوين <small class="pv-n">3<\/small><\/h2>/);
  // One line: the name, the link that opens "your own code", the main button. No code box until it is asked for.
  const form = html.slice(html.indexOf('<form'), html.indexOf('</form>'));
  assert.deepStrictEqual([...form.matchAll(/<(input|button)\b[^>]*?(?:id="([\w-]+)"|data-(pv-own)|type="(submit)")/g)].map((m) => m[2] || m[3] || m[4]), ['pv-name', 'pv-own', 'submit']);
  assert.doesNotMatch(form, /id="pv-own"|required/);
  assert.match(form, /placeholder="اسم المدعو، مثلًا: منى"/);
  assert.match(form, /<span>اعمل لينك دعوة<\/span>/);
  // The rows, the newest first: state, code, visits; the buttons a state allows.
  const rows = html.split('<div class="na-row pv-row').slice(1);
  assert.strictEqual(rows.length, 3);
  const tagOf = (r) => r.match(/<span class="na-tag (\w*) ?pv-tag">([^<]+)</).slice(1, 3);
  const buttons = (r) => [...r.matchAll(/<(?:a|button) class="btn btn-sm[^>]*>([^<]+)</g)].map((m) => m[1]);
  assert.deepStrictEqual(rows.map(tagOf), [['amber', 'لسه ما فتحش اللينك'], ['', 'متوقف'], ['green', 'فتح اللينك']]);
  assert.deepStrictEqual(rows.map(buttons), [['واتساب', 'انسخ اللينك', 'وقّف الدخول', 'شيل'], ['رجّع الدخول', 'شيل'], ['واتساب', 'انسخ اللينك', 'وقّف الدخول', 'شيل']]);
  assert.match(rows[2], /<small>الكود: <code dir="ltr">CODEONE1<\/code>، زيارة واحدة، آخر زيارة ٢٩ نوفمبر<\/small>/);
  assert.match(rows[0], /<small>الكود: <code dir="ltr">CODETRI3<\/code><\/small>/);
  assert.match(rows[0], /<b dir="auto">أستاذ &lt;خالد&gt;<\/b>/, 'a typed name is text');
  // The long link is in no row's words: only inside the WhatsApp link's address, with the person's name.
  const words = html.replace(/<[^>]*>/g, ' ');
  assert.doesNotMatch(words, /invite=|https?:/);
  for (const r of rows) assert.strictEqual((r.match(/invite(?:=|%3D)/g) || []).length, r.includes('wa.me') ? 1 : 0);
  assert.match(rows[2], /href="https:\/\/wa\.me\/\?text=[^"]*https%3A%2F%2Fsite\.example%2F%3Finvite%3DCODEONE1"/);
  assert.match(code(PREVIEW).match(/function row\(p\) \{[\s\S]*?\n  \}/)[0].replace(/waLink\(p\)/g, ''), /^(?![\s\S]*p\.link)/, 'the row never prints the link');
});

test('Private preview: open to everyone says so, and the empty state follows the state', async () => {
  const open = previewCtx({ data: { on: false, people: [] } });
  await open.ctx.AdminPreview.show();
  assert.match(open.html(), /<b class="pv-state-v">مفتوح للكل<\/b>\s*<small>أي حد يقدر يشوف الموقع ويطلب\. لينكات الدعوة مش محتاجة دلوقتي\.<\/small>/);
  assert.match(open.html(), /data-pv-switch>رجّع الموقع خاص<\/button>/);
  assert.match(open.html(), /<div class="na-empty pv-empty"><b>لسه مفيش حد مدعو<\/b><span>الدعوات بتتستخدم لما الموقع يبقى خاص\. تقدر تجهّزها من دلوقتي\.<\/span><\/div>/);
  assert.doesNotMatch(open.html(), /class="pv-n"/, 'no count beside the heading');
  const priv = previewCtx({ data: { on: true, people: [] } });
  await priv.ctx.AdminPreview.show();
  assert.match(priv.html(), /<span>اكتب اسم واعمل له لينك دعوة، وابعته على واتساب\.<\/span>/);
  const en = previewCtx({ data: { on: true, people: [MONA] }, lang: 'en' });
  await en.ctx.AdminPreview.show();
  assert.match(en.html(), /<span class="pv-state-l">The site is now<\/span>\s*<b class="pv-state-v">Private: invited people only<\/b>/);
  assert.match(en.html(), /<small>Code: <code dir="ltr">CODEONE1<\/code> · 1 visit · last visit 29 November<\/small>/);
});

test('Private preview: the switch asks in the page first, and nothing is sent unless the answer is yes', async () => {
  const pv = previewCtx({ data: { on: true, people: [] }, answers: [null, 'ok', 'ok'] });
  await pv.ctx.AdminPreview.show();
  await pv.click('[data-pv-switch]');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(pv.asked[0])), { cancel: 'إلغاء', title: 'تفتح الموقع للكل دلوقتي؟', text: 'أي حد معاه العنوان هيقدر يشوف الموقع ويطلب، وجوجل يقدر يظهّره في البحث.', ok: 'افتح الموقع للكل' });
  assert.deepStrictEqual(pv.writes(), [], 'Cancel: nothing sent');
  await pv.click('[data-pv-switch]');
  assert.deepStrictEqual(pv.writes(), [['PUT', '/api/admin/preview', { on: false }]]);
  assert.strictEqual(pv.toasts.pop().text, 'الموقع بقى مفتوح للكل.');
  assert.match(pv.html(), /مفتوح للكل/);
  await pv.click('[data-pv-switch]');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(pv.asked[2])), { cancel: 'إلغاء', title: 'ترجّع الموقع خاص؟', text: 'المدعوين اللي في القائمة (الشغالين) وإنت والفريق بس هتقدروا تدخلوا. أي حد تاني هيشوف صفحة «قريبًا».', ok: 'رجّع الموقع خاص' });
  assert.deepStrictEqual(pv.writes()[1], ['PUT', '/api/admin/preview', { on: true }]);
  assert.strictEqual(pv.toasts.pop().text, 'الموقع بقى خاص.');
});

test('Private preview: stopping asks and answers with «تراجع»; removing asks and offers stopping instead', async () => {
  const pv = previewCtx({ data: { on: true, people: [MONA, HEBA] }, answers: [null, 'ok', null, 'alt', 'ok'] });
  await pv.ctx.AdminPreview.show();
  // «وقّف الدخول»: Cancel, then yes.
  await pv.click('[data-pv-off]', 'p1');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(pv.asked[0])), { cancel: 'إلغاء', title: 'توقّف دخول منى؟', text: 'اللينك بتاعه هيبطل يشتغل على طول، وتقدر ترجّعه بعدين.', ok: 'وقّف الدخول' });
  assert.deepStrictEqual(pv.writes(), []);
  await pv.click('[data-pv-off]', 'p1');
  assert.deepStrictEqual(pv.writes(), [['PATCH', '/api/admin/preview/people/p1', { off: true }]]);
  let toast = pv.toasts.pop();
  assert.deepStrictEqual([toast.text, toast.action.label], ['دخول منى اتوقف.', 'تراجع']);
  // «تراجع»: let in again, said so, no question.
  toast.action.run();
  await new Promise((r) => setImmediate(r));
  assert.deepStrictEqual(pv.writes()[1], ['PATCH', '/api/admin/preview/people/p1', { off: false }]);
  toast = pv.toasts.pop();
  assert.deepStrictEqual([toast.text, toast.action], ['منى يقدر يدخل تاني.', undefined]);
  // «رجّع الدخول» on someone stopped: at once.
  await pv.click('[data-pv-off]', 'p2');
  assert.strictEqual(pv.asked.length, 2, 'no question to let someone in again');
  assert.deepStrictEqual(pv.writes()[2], ['PATCH', '/api/admin/preview/people/p2', { off: false }]);
  // «شيل»: Cancel; then "stop instead"; then, stopped already, the question has no such answer and yes removes.
  await pv.click('[data-pv-remove]', 'p1');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(pv.asked[2])), { cancel: 'إلغاء', title: 'تشيل دعوة منى؟', text: 'اللينك بتاعه هيبطل يشتغل على طول ومش هيرجع. لو عايز تدخّله تاني هتعمل له دعوة جديدة.', ok: 'شيل الدعوة', danger: true, alt: 'وقّف الدخول بدل كده' });
  assert.strictEqual(pv.writes().length, 3);
  await pv.click('[data-pv-remove]', 'p1');
  assert.deepStrictEqual(pv.writes()[3], ['PATCH', '/api/admin/preview/people/p1', { off: true }]);
  assert.strictEqual(pv.toasts.pop().text, 'دخول منى اتوقف.');
  await pv.click('[data-pv-remove]', 'p1');
  assert.strictEqual(pv.asked[4].alt, '');
  assert.deepStrictEqual(pv.writes()[4], ['DELETE', '/api/admin/preview/people/p1', null]);
  assert.strictEqual(pv.toasts.pop().text, 'دعوة منى اتشالت.');
  assert.doesNotMatch(pv.html(), /<b dir="auto">منى<\/b>/, 'her row is gone');
});
