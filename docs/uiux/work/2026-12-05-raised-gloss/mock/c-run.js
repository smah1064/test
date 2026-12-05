// Renders every picture of the second sheet (mine) in both languages -> ../img/*.webp (never overwrites an existing file)
// Usage: NODE_PATH=/opt/node-tools/node_modules node c-run.js [filter]
const {spawn,execFileSync}=require('child_process');const path=require('path');const fs=require('fs');
const SCR='/tmp/claude-0/s/648517087483/scratchpad/gloss/shotsC';const IMG=path.join(__dirname,'..','img');
const names={b01a:'b01a-black-chip',b01b:'b01b-black-toast',b02a:'b02a-print-black-back',b02b:'b02b-print-black-layers',b02c:'b02c-ink-warning',b03:'b03-gloss-on-black',c01a:'c01a-library-tag',c01b:'c01b-ready-banner',c02a:'c02a-turn-off-confirm',c02b:'c02b-turn-off-toast',c02c:'c02c-both-to-front'};
const jobs=[];
for(const k of Object.keys(names))for(const l of ['ar','en'])jobs.push({cmd:['c-pictures.js',k,l],out:`${names[k]}-${l}-360`});
for(const l of ['ar','en']){jobs.push({cmd:['c-b00.js',l],out:`b00-two-ways-${l}-360`});jobs.push({cmd:['c-b04.js','a',l],out:`b04a-preview-black-${l}-360`});jobs.push({cmd:['c-b04.js','b',l],out:`b04b-proof-black-${l}-360`});}
const filter=process.argv[2];const todo=jobs.filter(j=>!filter||j.out.includes(filter));
let i=0,running=0,fail=0;
function next(){
  while(running<3&&i<todo.length){
    const j=todo[i++];running++;const png=path.join(SCR,j.out+'.png');
    const args=j.cmd[0]==='c-b04.js'?[j.cmd[0],j.cmd[1],j.cmd[2],png]:j.cmd[0]==='c-b00.js'?[j.cmd[0],j.cmd[1],png]:[j.cmd[0],j.cmd[1],j.cmd[2],png];
    const c=spawn('node',args,{cwd:__dirname,env:process.env,stdio:['ignore','pipe','pipe']});
    let log='';c.stdout.on('data',d=>log+=d);c.stderr.on('data',d=>log+=d);
    c.on('close',code=>{running--;
      try{
        if(code!==0)throw new Error('exit '+code+' '+log.slice(-300));
        const m=log.match(/meter: (\{.*\})/);if(m&&m[1]!=='{}')console.log('METER',j.out,m[1]);
        if(/errors: \[[^\]]/.test(log)||/\["[^\]]/.test(log.split('\n').slice(-2).join('')))console.log('CONSOLE?',j.out,log.trim().slice(-300));
        const webp=path.join(IMG,j.out+'.webp');
        execFileSync('python3',['-c',`from PIL import Image;import os,sys
if os.path.exists('${webp}') and ${process.env.KEEP?'True':'False'}: sys.exit(0)
im=Image.open('${png}').convert('RGB')
for q in (85,80,75,70,65,60):
    im.save('${webp}','WEBP',quality=q,method=6)
    if os.path.getsize('${webp}')<350000:break
print('${j.out}',im.size,os.path.getsize('${webp}'),q)`],{stdio:'inherit'});
      }catch(e){fail++;console.log('FAIL',j.out,e.message);}
      if(i<todo.length)next();else if(running===0)console.log('done, failures:',fail);
    });
  }
}
next();
