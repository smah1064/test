// db-: makes db-words.js from the tables of ../ux-spec.md section 5 (Arabic column only), so no word is typed again by hand.
// Also checks that every literal sentence the pictures take from the spec's prose (LIT below) exists there word for word.
const fs = require('fs'); const path = require('path');
const spec = fs.readFileSync(path.join(__dirname, '..', 'ux-spec.md'), 'utf8');
const W = {};
// 1. table rows: | key | English | Arabic |   (keys joined by " / " take the Arabic split by " / "; short keys take the first key's prefix)
for (const line of spec.split('\n')) {
  const m = /^\|\s*(da\.[^|]+?)\s*\|\s*([^|]*?)\s*\|\s*([^|]*?)\s*\|\s*$/.exec(line);
  if (!m || /^-+$/.test(m[1])) continue;
  const keys = m[1].split(/\s*\/\s*/); const ars = m[3].split(/\s*\/\s*/);
  if (keys.length === 1) { W[keys[0]] = m[3]; continue; }
  const base = keys[0].replace(/[^.]+$/, '');
  keys.forEach((k, i) => { if (!/^da\./.test(k)) k = base + k; if (ars[i] !== undefined) W[k] = ars[i]; });
}
// 2. inline entries: `key` “English” «Arabic»   (5.7 to 5.10)
for (const m of spec.matchAll(/`(da\.[a-zA-Z.]+|[a-zA-Z]+)`\s+“[^”]*”\s+«([^»]*)»/g)) if (!W[m[1]]) W[m[1]] = m[2];
// the four forms of «قسم» (5.9): `da.sub.one/two/few/many`
{ const m = /`da\.sub\.one\/two\/few\/many`[^«]*«([^»]*)»/.exec(spec); if (m) { const a = m[1].split(' / '); ['one', 'two', 'few', 'many'].forEach((f, i) => { W['da.sub.' + f] = a[i]; }); } }
// 3. sentences taken from the prose of the spec (S8 to S13): each must be in the spec exactly as written.
const LIT = {
  'sj.follow3': '{what} بتتبع القايمة دي',
  'sj.effectWhy': 'مش هتبان على ألوانه',
  'ap.resultMany': 'هيتغيّر ٧، عندهم أصلًا ٤، اتخطّى ١',
  'ap.resultSubject': 'بتتغيّر ٢٢ تصميم، ٢ مش هيتغيّروا',
  'ap.resultOne': 'من ٢٦ لـ٢٧ منتج',
  'ap.warnForced': 'شغّال رغم التحذير: بانر فليكس بحلقات (الشكل)',
  'ap.warnLicence': 'برّه قائمة الترخيص: ماوس باد كبير',
  'ap.colours': 'ألوان: تيشيرت كلاسيك ٤ من ٧',
  'pr.joinOne': 'هينضم ١٥ تصميم. ١ مش مناسب وهيفضل مقفول: ضيفه من التصميم نفسه.',
  'sj.empty2': 'القسم ده مفيهوش منتجات',
  'pr.countLine': 'تصميم جاهز معروض',
  'sq.name': 'مش كسلان، أنا في وضع توفير الطاقة (كسلان)',
  'sq.cat': 'جمل مضحكة',
  'p.canvas': 'لوحة كانفاس (طولية)',
  'p.desk': 'نتيجة مكتب (ستاند)',
  'p.mug': 'مج سيراميك',
  'p.greeting': 'كارت تهنئة',
  'p.postcards': 'كروت بوستال وكروت شكر',
  'p.magic': 'مج سحري',
  'p.deskmat': 'ماوس باد كبير (ديسك مات)',
  'p.banner': 'بانر فليكس بحلقات',
  'p.tshirt': 'تيشيرت كلاسيك',
  'g.apparel': 'ملابس', 'g.home': 'المنزل', 'g.acc': 'إكسسوارات', 'g.stat': 'أدوات مكتبية', 'g.occ': 'مناسبات', 'g.school': 'المدرسة', 'g.biz': 'للأعمال', 'g.photo': 'صور',
  'c.ramadan': 'رمضان', 'c.kids': 'أطفال',
  'lic.line': 'التصميمات المرخّصة قايمتها لوحدها.',
  'a.who': 'المنتجات والتصميمات', 'a.mgmt': 'الإدارة',
  'chip.adjusted': 'معدّلة', 'chip.waiting': 'تعديلها مستني', 'chip.licence': 'برّه الترخيص', 'chip.none': 'مش على أي منتج'
};
const L = {};
for (const [k, v] of Object.entries(LIT)) {
  const probe = v.replace(/\{what\}/, '').trim();
  if (!spec.includes(probe)) throw new Error('not in the spec: ' + k + ' = ' + v);
  L[k] = v;
}
const need = ['da.sj.title', 'da.sj.intro', 'da.sj.follow', 'da.sj.changed', 'da.sj.own', 'da.sj.moves', 'da.sj.effect', 'da.sj.see', 'da.pr.title', 'da.pr.sub', 'da.pr.count', 'da.pr.join', 'da.pr.byHand', 'da.pr.add', 'da.b.title', 'da.b.add', 'da.b.s1', 'da.b.k.already', 'da.b.k.skipped', 'da.b.k.misfit', 'da.b.go.add', 'da.b.force', 'da.b.more', 'da.f.adjusted', 'da.t.lock', 'da.e.subjectLine', 'da.e.allCats', 'da.ap.one', 'da.apf.design', 'da.apf.stay', 'da.c.notOn', 'da.c.cartReason', 'da.c.changeProduct', 'da.c.changeColour', 'da.tag.subject', 'da.tag.added', 'da.d.groupOf', 'da.sum.title', 'da.sum.added', 'da.sum.removed', 'da.sum.result', 'da.chg.one', 'da.chg.many', 'da.d.save', 'da.d.send', 'da.d.discard', 'da.sub.many', 'da.why.shape', 'da.why.licence', 'da.col.min'];
for (const k of need) if (!W[k]) throw new Error('missing key from the spec tables: ' + k);
fs.writeFileSync(path.join(__dirname, 'db-words.js'), '// made by db-words-build.js from ux-spec.md section 5 and the prose checks: do not edit by hand\n(function (g) { g.DBW = ' + JSON.stringify(W, null, 1) + '; g.DBL = ' + JSON.stringify(L, null, 1) + '; })(typeof window !== "undefined" ? window : globalThis);\n');
console.log('db-words.js:', Object.keys(W).length, 'keys,', Object.keys(L).length, 'sentences');
