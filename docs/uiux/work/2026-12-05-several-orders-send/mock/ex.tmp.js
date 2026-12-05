const T = require('./t-lib.js');
const tick = (pods) => `(${JSON.stringify(pods)}).forEach(function(pod){[...document.querySelectorAll('#up-next [data-pick]')].filter(function(x){return (x.closest('[class*=item], .card')||x.parentElement.parentElement).textContent.includes(pod)}).forEach(function(x){x.click()})})`;
(async()=>{const b=await T.chromium.launch();
for (const pods of [['POD-1029','POD-1030'],['POD-1010','POD-1029'],['POD-1010','POD-1013'],['POD-1010','POD-1013','POD-1016'],['POD-1013','POD-1029']]) {
 const p=await T.open(b,{lang:'ar',w:1366,h:900,role:'ops'});
 await p.evaluate(()=>document.querySelector('[data-tab="queue"]').click()); await p.waitForTimeout(2500);
 await p.evaluate(tick(pods)); await p.waitForTimeout(400);
 await p.evaluate(()=>document.querySelector('[data-pick-send]').click()); await p.waitForTimeout(2500);
 console.log(pods.join('+'), await p.evaluate(()=>{const h=document.querySelector('#na-panel-h');return JSON.stringify({h:h&&h.textContent.trim(),houses:[...document.querySelectorAll('.sc-list label, .sc-list .sc-card')].map(x=>x.textContent.trim().slice(0,40)),blank:!!document.querySelector('.whm'), slip:(document.querySelector('.whm')||{textContent:''}).textContent.slice(0,80)})}));
 await p.context().close();}
await b.close();})();
