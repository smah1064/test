// wb-: writes wb-words.js from the tables of ../ux-spec.md (sections 5.1, 5.2, 5.3, 5.5) and the three by-marker words of 4.2.
// Nothing is typed by hand: run this after any change of the spec's wording, then re-shoot.   node wb-words-build.js
const fs = require('fs');
const path = require('path');
const spec = fs.readFileSync(path.join(__dirname, '..', 'ux-spec.md'), 'utf8');
const W = {};
for (const line of spec.split('\n')) {
  const m = /^\|\s*([a-zA-Z][\w.]*)\s*\|\s*(.+?)\s*\|\s*(.+?)\s*\|\s*$/.exec(line);
  if (m && /^(wk|msg|hj|mail)\./.test(m[1])) W[m[1]] = [m[2], m[3]];
}
// 4.2: «من الورشة», «من الفريق» (ebda3 mark), «من الفريق، بعد مكالمة»; «من الورشة»
const row = spec.split('\n').find((l) => /Under each step: when and \*\*by whom\*\*/.test(l)) || '';
const q = [...row.matchAll(/«([^»]+)»/g)].map((x) => x[1]);
const find = (re) => q.find((x) => re.test(x));
W['by.workshop'] = ['', find(/^من الورشة$/)];
W['by.team'] = ['', find(/^من الفريق$/)];
const call = find(/بعد مكالمة/) || '';
W['by.call'] = ['', call.split('،').pop().trim()];
// 4.3 and 4.5: the chip «محتاجين الإدارة», the button «كلّمهم»; the word «محتاجاك» is the third word of the mail subject
const one = (re) => { const m = re.exec(spec); return m ? m[1] : ''; };
W['chip.mgmt'] = ['', one(/(محتاجين الإدارة)/)];
W['alert.talk'] = ['', one(/«(كلّمهم)»/)];
W['alert.needsYou'] = ['', ((W['mail.alert.subject.noAnswer'] || ['', ''])[1].split(' ')[2] || '').replace(':', '')];
W['their.date'] = ['', one(/Their date \| «([^»{]+?) ?\{day\}»/)];
const out = `// Written by wb-words-build.js from ux-spec.md: do not edit by hand.\nwindow.WB_WORDS = ${JSON.stringify(W, null, 1)};\n`;
fs.writeFileSync(path.join(__dirname, 'wb-words.js'), out);
console.log('wb-words.js:', Object.keys(W).length, 'keys');
