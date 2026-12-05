// b00: the two ways to make a black card (an explaining picture). Usage: node c-b00.js <lang> <out.png>
const {chromium}=require('playwright');const path=require('path');const TX=require('./c-text.js');
const [lang,out]=process.argv.slice(2);const W=TX[lang];const ar=lang==='ar';
const card=(way)=>{
  // the card seen from the front (140 x 88), then the cut edge zoomed in a circle
  const orange=way===1?'#e8590c':'#4a2d22';
  const edge=way===1
    ? `<rect x="0" y="0" width="64" height="64" fill="#fff"/><rect x="0" y="0" width="52" height="64" fill="#1a1a1a"/><rect x="0" y="0" width="52" height="64" fill="#fff" opacity="0"/>`
    : `<rect x="0" y="0" width="64" height="64" fill="#1a1a1a"/>`;
  const stripe=way===1?`<rect x="52" y="0" width="7" height="64" fill="#fff"/><rect x="59" y="0" width="5" height="64" fill="#e3e6ec"/>`:`<rect x="59" y="0" width="5" height="64" fill="#e3e6ec"/>`;
  return `<svg viewBox="0 0 150 170" role="img" aria-hidden="true">
    <rect x="4" y="4" width="136" height="86" rx="3" fill="#1a1a1a" stroke="#e3e6ec" stroke-width="1"/>
    ${way===1?'<rect x="139" y="5" width="1.6" height="84" fill="#fff"/><rect x="5" y="88.5" width="134" height="1.6" fill="#fff"/>':''}
    <rect x="18" y="20" width="44" height="10" rx="2" fill="${orange}"/><rect x="18" y="38" width="64" height="5" rx="2" fill="#e9ecf1"/><rect x="18" y="49" width="48" height="5" rx="2" fill="#e9ecf1"/>
    <rect x="96" y="58" width="30" height="20" rx="2" fill="#6b2fb3" opacity="0"/>
    <line x1="140" y1="90" x2="104" y2="110" stroke="#9aa1ad" stroke-width="1" stroke-dasharray="3 3"/>
    <circle cx="75" cy="136" r="32" fill="#fff" stroke="#16181d" stroke-width="1.5"/>
    <clipPath id="c${way}"><circle cx="75" cy="136" r="31"/></clipPath>
    <g clip-path="url(#c${way})"><g transform="translate(43,104)">${edge}${stripe}</g></g>
    <rect x="43" y="104" width="64" height="64" fill="none"/>
  </svg>`;
};
(async()=>{
  const b=await chromium.launch();const c=await b.newContext({viewport:{width:360,height:780},deviceScaleFactor:2,hasTouch:true,isMobile:true,bypassCSP:true});
  const p=await c.newPage();const errs=[];p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('pageerror',e=>errs.push(String(e)));
  const html=`<!doctype html><html lang="${lang}" dir="${ar?'rtl':'ltr'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/css/styles.css"><link rel="stylesheet" href="/css/gloss-C.css"></head><body style="margin:0;background:#fff"><div class="b00"><div class="cols">
    <div class="col">${card(1)}<p>${W.blackHelp}</p></div>
    <div class="col">${card(2)}<p>${W.blackHelpSolid}</p></div></div></div></body></html>`;
  await p.route('**/b00.html',r=>r.fulfill({contentType:'text/html',body:html}));
  await p.route('**/css/gloss-C.css',r=>r.fulfill({contentType:'text/css',body:require('fs').readFileSync(path.join(__dirname,'gloss-C.css'))}));
  await p.goto('http://localhost:4493/b00.html',{waitUntil:'networkidle'});
  await p.waitForTimeout(500);
  const h=await p.evaluate(()=>Math.ceil(document.querySelector('.b00 .cols').getBoundingClientRect().bottom+20));
  await p.screenshot({path:out,clip:{x:0,y:0,width:360,height:h}});
  console.log('b00',lang,h,JSON.stringify(errs));await b.close();
})();
