// node scripts/test_warrior_transition_art_v147.cjs <folder> [--base=commit]
// Render the seven articulated death stages in eight directions and a restored run.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const out=process.argv[2],base=process.argv.find(a=>a.startsWith('--base='))?.slice(7);
assert.ok(out);if(base)assert.match(base,/^[a-f0-9]{7,40}$/);fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'});
 const errors=[];
 try{
  const context=await browser.newContext(),page=await context.newPage();
  page.on('pageerror',e=>errors.push(String(e)));
  await page.route('**/*',r=>{
   const u=new URL(r.request().url()),file=u.pathname.slice(1);
   if(u.origin!=='http://localhost:8176')return r.abort();
   if(!file)return r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><style>body{margin:0}</style><canvas></canvas>'});
   if(!/^(prototype\/[a-z\d_.\/-]+\.(mjs|html|css|json|svg)|assets\/[a-z\d_.\/-]+\.(png|webp|wav|svg))$/i.test(file))return r.abort();
   if(base&&file==='prototype/warrior.mjs')return r.fulfill({contentType:'text/javascript',body:execFileSync('git',['show',base+':'+file])});
   return r.fulfill({path:file,contentType:({'.mjs':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.wav':'audio/wav','.svg':'image/svg+xml'})[path.extname(file)]});
  });
  await page.goto('http://localhost:8176/');
  const reports=[];
  for(const zoom of [1,3]){
   const {png,...report}=await page.evaluate(async zoom=>{
    const {loadWarriorRemainsSprites,drawWarriorRemains}=await import('/prototype/warrior.mjs');
    const art=loadWarriorRemainsSprites(),images=[];
    const collect=o=>{if(o instanceof Image)images.push(o);else if(o&&typeof o==='object')Object.values(o).forEach(collect)};collect(art);
    for(const im of images)if(im.dataset.poseSrc)im.src=im.dataset.poseSrc;
    await Promise.all(images.map(im=>im.decode()));
    const cellW=zoom===1?170:270,cellH=zoom===1?150:260,left=140,top=112;
    const canvas=document.querySelector('canvas');canvas.width=left+8*cellW+16;canvas.height=top+7*cellH+36;
    const g=canvas.getContext('2d');g.fillStyle='#0a171a';g.fillRect(0,0,canvas.width,canvas.height);
    g.fillStyle='#b9e3ce';g.font='600 14px monospace';g.fillText('SURVIE / GUERRIER 1986',24,28);
    g.fillStyle='#e3ece7';g.font='600 27px system-ui';g.fillText('Sept étapes de chute · huit directions',24,64);
    g.textAlign='center';g.fillStyle='#b7d5c9';g.font='14px monospace';
    ['E','SE','S','SO','O','NO','N','NE'].forEach((d,i)=>g.fillText(d,left+(i+.5)*cellW,96));
    const poses=[['Chute',0],['Bascule',4],['Repli',8],['Effondrement',12],['Contact',17],['Relâchement',22],['Au sol',26]],rows=[];
    for(const [row,[label,age]] of poses.entries())for(let i=0;i<8;i++){
     const x=left+i*cellW,y=top+row*cellH,px=x+cellW/2,py=y+cellH*.8;
     g.fillStyle='#26373b';g.fillRect(x+1,y+1,cellW-2,cellH-2);
     if(!i){g.textAlign='left';g.fillStyle='#d8e6de';g.font='600 16px system-ui';g.fillText(label,20,y+cellH/2);g.font='12px monospace';g.fillStyle='#a8c5b9';g.fillText(zoom===1?'90 × 72 px':'Zoom × 3',20,y+cellH/2+22)}
     const body={at:0,x:0,y:0,heading:i*Math.PI/4},before=JSON.stringify(body);
     g.save();g.translate(px,py);g.scale(zoom,zoom);drawWarriorRemains(g,[body],age,art);g.restore();
     g.strokeStyle='#e3b976';g.lineWidth=1;g.beginPath();g.moveTo(px-3,py);g.lineTo(px+3,py);g.moveTo(px,py-3);g.lineTo(px,py+3);g.stroke();
     const data=g.getImageData(x+1,y+1,cellW-2,cellH-2).data;let hash=0;for(let k=0;k<data.length;k++)hash=Math.imul(hash^data[k],16777619);
     rows.push({pose:label,heading:i,hash,unchanged:before===JSON.stringify(body)});
    }
    g.textAlign='left';g.font='12px monospace';g.fillStyle='#b0c9bd';g.fillText('Croix ambre = pivot au sol. Poses 3D du modèle existant. Conformité artistique 1:1 à vérifier.',24,canvas.height-14);
    return {zoom,images:images.length,rows,png:canvas.toDataURL()};
   },zoom);
   assert.equal(report.rows.length,56);assert.ok(report.rows.every(r=>r.unchanged));
   if(!base)assert.equal(new Set(report.rows.map(r=>r.hash)).size,56);
   fs.writeFileSync(path.join(out,zoom===1?'remains-native.png':'remains-detail.png'),Buffer.from(png.split(',')[1],'base64'));reports.push(report);
  }
  const {png:sequencePng,...sequence}=await page.evaluate(async()=>{
   const mod=await import('/prototype/warrior.mjs'),art=mod.loadWarriorRemainsSprites(),images=[];
   const collect=o=>{if(o instanceof Image)images.push(o);else if(o&&typeof o==='object')Object.values(o).forEach(collect)};collect(art);
   for(const im of images)if(im.dataset.poseSrc)im.src=im.dataset.poseSrc;
   await Promise.all(images.map(im=>im.decode()));
   const ages=[0,2,4,6,8,10,12,15,17,20,22,25,26],headings=[0,Math.PI/2,Math.PI*1.25];
   const board=document.querySelector('canvas'),left=110,top=112,w=108,h=142;board.width=left+ages.length*w+18;board.height=top+3*h+42;
   const g=board.getContext('2d');g.fillStyle='#0a171a';g.fillRect(0,0,board.width,board.height);
   g.fillStyle='#b9e3ce';g.font='600 14px monospace';g.fillText('SURVIE / GUERRIER 1986 / V1.47',24,28);
   g.fillStyle='#e3ece7';g.font='600 25px system-ui';g.fillText('Chronologie de la chute · échelle native',24,63);
   g.textAlign='center';g.fillStyle='#b7d5c9';g.font='13px monospace';ages.forEach((age,i)=>g.fillText('t + '+age,left+(i+.5)*w,96));
   const rows=[];
   for(const [row,heading] of headings.entries())for(const [col,age] of ages.entries()){
    const x=left+col*w,y=top+row*h,body={at:0,x:0,y:0,heading},before=JSON.stringify(body);
    g.fillStyle='#26373b';g.fillRect(x+1,y+1,w-2,h-2);
    if(!col){g.textAlign='left';g.fillStyle='#d8e6de';g.font='600 14px system-ui';g.fillText(['Est','Sud','Sud-ouest'][row],16,y+h/2)}
    g.save();g.translate(x+w/2,y+h*.8);mod.drawWarriorRemains(g,[body],age,art);g.restore();
    const pixels=g.getImageData(x+1,y+1,w-2,h-2).data;let hash=0;for(let i=0;i<pixels.length;i++)hash=Math.imul(hash^pixels[i],16777619);
    rows.push({row,age,stage:(mod.warriorRemainsStage||mod.warriorRemainsPose)(age),hash,unchanged:before===JSON.stringify(body)});
   }
   g.fillStyle='#abc8ba';g.textAlign='left';g.font='12px monospace';g.fillText('Même durée. Chaque changement vient d’une pose articulée du modèle. Les vues sources restent intactes.',24,board.height-15);
   return {rows,images:images.length,png:board.toDataURL()};
  });
  assert.equal(sequence.rows.length,39);assert.ok(sequence.rows.every(r=>r.unchanged));
  if(!base)assert.equal(new Set(sequence.rows.map(r=>r.hash)).size,21);
  fs.writeFileSync(path.join(out,'remains-sequence.png'),Buffer.from(sequencePng.split(',')[1],'base64'));reports.push({mode:'sequence',...sequence});
  const local=name=>import(path.resolve('prototype',name+'.mjs'));
  const {create,fits}=await local('core'),{serializeRun,restoreRun,SAVE_KEY}=await local('save');
  const {newProfile,PROFILE_KEY}=await local('meta'),{newProgression}=await local('progression');
  const profile=newProfile();profile.progression=newProgression(true);
  const run=create(12345,'weapon_m41a','mission_extract');Object.assign(run,{tick:100,kills:21,nextId:22,nextSpawn:100000,paused:true});
  Object.assign(run.p,{x:320,y:688});assert.ok(fits(run.grid,run.p.x,run.p.y));
  run.warriorRemains=Array.from({length:21},(_,i)=>({id:i+1,x:112+i%3*192,y:496+Math.floor(i/3)*64,heading:[0,Math.PI*.75,-Math.PI/2][i%3],at:run.tick-[0,4,8,12,17,22,26][Math.floor(i/3)]}));
  run.warriorRemains.sort((a,b)=>a.at-b.at);
  const raw=serializeRun(run);assert.equal(restoreRun(raw).warriorRemains.length,21);
  await page.addInitScript(({key,raw,profileKey,profile})=>{localStorage.setItem(key,raw);localStorage.setItem(profileKey,JSON.stringify(profile));localStorage.setItem('as-volume','0');}, {key:SAVE_KEY,raw,profileKey:PROFILE_KEY,profile});
  for(const [width,height] of [[1440,900],[390,844]]){
   await page.setViewportSize({width,height});
   await page.goto('http://localhost:8176/prototype/index.html?contrat=mission_extract&reprendre=1',{waitUntil:'networkidle'});
   await page.waitForFunction(()=>document.querySelector('#save-status')?.textContent.includes('restaurée'));
   await page.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(x=>x.close());document.querySelector('#field-console').style.display='none'});
   await page.waitForTimeout(600);
   await page.screenshot({path:path.join(out,'survival-'+width+'.png')});
  }
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(out,'death-art.json'),JSON.stringify({browser:browser.version(),base:base||null,scope:'56 death views across seven stages, restored paused survival fixtures, no human 1:1 approval',reports,errors},null,2)+'\n');
  console.log('PASS 56 views across seven stages, native and detail, 2 restored survival captures');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1;});
