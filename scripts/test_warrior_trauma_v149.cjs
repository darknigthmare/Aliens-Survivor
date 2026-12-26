// node scripts/test_warrior_trauma_v149.cjs <capture-prefix> <baseline-commit> [--ui-only]
// Paired actual-renderer plates; local requests only. No protected reference media.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const prefix=process.argv[2],base=process.argv[3];assert.ok(prefix);assert.match(base,/^[a-f0-9]{7,40}$/);
const mime={'.mjs':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.wav':'audio/wav','.svg':'image/svg+xml'};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'}),errors=[],reports=[];
 async function open(phase,viewport={width:1440,height:900}){
  const context=await browser.newContext({viewport,reducedMotion:'reduce'}),page=await context.newPage(),sourceCache=new Map();
  page.on('pageerror',e=>errors.push(String(e)));
  await page.addInitScript(()=>{
   window.imageQueue=[];window.pendingImages=new Set();window.Image=class extends Image{
    constructor(...a){super(...a);window.imageQueue.push(this);window.pendingImages.add(this);for(const type of ['load','error'])this.addEventListener(type,()=>window.pendingImages.delete(this))}
   };
  });
  await page.route('**/*',r=>{
   const url=new URL(r.request().url()),file=url.pathname.slice(1);
   if(url.origin!=='http://localhost:8176')return r.abort();
   if(!file)return r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><canvas></canvas>'});
   if(!/^(prototype\/[a-z\d_.\/-]+\.(mjs|html|css|json|svg)|assets\/[a-z\d_.\/-]+\.(png|webp|wav|svg))$/i.test(file))return r.abort();
   let body;
   if(phase==='before'&&file.startsWith('prototype/')){
    if(!sourceCache.has(file))sourceCache.set(file,execFileSync('git',['show',base+':'+file]));body=sourceCache.get(file);
   }else body=fs.readFileSync(file);
   return r.fulfill({body,contentType:mime[path.extname(file)]});
  });
  return {context,page};
 }
 try{
  if(!process.argv.includes('--ui-only')){
  for(const phase of ['before','after']){
   const folder=prefix+'-'+phase;fs.mkdirSync(folder,{recursive:true});
   const {context,page}=await open(phase);await page.goto('http://localhost:8176/');
   const result=await page.evaluate(async phase=>{
    const mod=await import('/prototype/warrior.mjs'),sprites=mod.loadWarriorRemainsSprites();
    const trauma=phase==='after'?await import('/prototype/warrior-trauma-art.mjs'):null;
    const parts=['leftArm','rightArm','leftLeg','rightLeg','tail'],labels=['Bras gauche','Bras droit','Jambe gauche','Jambe droite','Queue'];
    const ages=[0,4,8,12,17,22,26],names=['Impact','Bascule','Repli','Chute','Contact','Retombée','Dépouille'];
    const board=document.querySelector('canvas'),g=board.getContext('2d',{willReadFrequently:true}),warm=document.createElement('canvas').getContext('2d');
    const cellCanvas=document.createElement('canvas');cellCanvas.width=178;cellCanvas.height=270;const cg=cellCanvas.getContext('2d',{willReadFrequently:true});
    const plates={},rows=[];let peakBytes=0,peakImages=0;
    const bodyFor=(part,cap)=>({id:149,x:0,y:0,heading:cap*Math.PI/4,at:0,sever:{part,angle:Math.atan2(Math.sin(cap*Math.PI/4+.5),Math.cos(cap*Math.PI/4+.5))}});
    async function decoded(body,age,reduced){
     for(let round=0;round<4;round++){
      mod.drawWarriorRemains(warm,[body],age,sprites,reduced);
      const requested=window.imageQueue.splice(0).filter(im=>im.getAttribute('src'));if(!requested.length)break;
      await Promise.all(requested.map(im=>im.decode()));
     }
     if(trauma){const art=trauma.warmWarriorTrauma(body.sever.part,body.heading);if(!art.body.naturalWidth||!art.pieces.naturalWidth)throw Error('Missing trauma atlas');
      const m=trauma.warriorTraumaArtMetrics();peakBytes=Math.max(peakBytes,m.estimatedPixelBytes);peakImages=Math.max(peakImages,m.images);
      if(m.images>48||m.estimatedPixelBytes>32*1024*1024)throw Error('Trauma cache exceeded its bounds');
     }
    }
    function setup(title,reduced=false){
     board.width=1624;board.height=2036;g.fillStyle='#0a171a';g.fillRect(0,0,board.width,board.height);
     g.fillStyle='#b9e3ce';g.font='600 14px monospace';g.fillText('SURVIE / GUERRIER 1986 / V1.49',24,28);
     g.fillStyle='#e3ece7';g.font='600 27px system-ui';g.fillText(title+(reduced?' · mouvements réduits':''),24,64);
     g.font='13px monospace';g.textAlign='center';g.fillStyle='#b7d5c9';['E','SE','S','SO','O','NO','N','NE'].forEach((s,i)=>g.fillText(s,168+(i+.5)*180,96));
    }
    function cell(row,cap,body,age,reduced){
     const x=168+cap*180,y=112+row*272;cg.fillStyle='#26373b';cg.fillRect(0,0,178,270);
     if(!cap){g.textAlign='left';g.fillStyle='#d8e6de';g.font='600 14px system-ui';g.fillText(names[row],18,y+58);g.font='12px monospace';g.fillText(age+' t · ×2 / native',18,y+78)}
     const before=JSON.stringify(body);
     for(const [dy,zoom] of [[112,2],[238,1]]){cg.save();cg.translate(89,dy-1);cg.scale(zoom,zoom);mod.drawWarriorRemains(cg,[body],age,sprites,reduced);cg.restore()}
     g.drawImage(cellCanvas,x+1,y+1);
     if(JSON.stringify(body)!==before)throw Error('Renderer mutated a persisted body');
     const rgba=cg.getImageData(0,0,178,270).data;let hash=0;for(let i=0;i<rgba.length;i++)hash=Math.imul(hash^rgba[i],16777619);
     rows.push({part:body.sever.part,cap,age,reduced,hash});
    }
    for(let partIndex=0;partIndex<parts.length;partIndex++)for(const reduced of [false,true]){
     setup(labels[partIndex]+' · sept étapes et huit caps',reduced);
     for(let row=0;row<7;row++)for(let cap=0;cap<8;cap++){
      const body=bodyFor(parts[partIndex],cap);await decoded(body,ages[row],reduced);cell(row,cap,body,ages[row],reduced);
     }
     plates[parts[partIndex]+(reduced?'-reduced':'')]=board.toDataURL();
    }
    board.width=960;board.height=676;g.fillStyle='#0a171a';g.fillRect(0,0,board.width,board.height);
    g.fillStyle='#e3ece7';g.font='600 25px system-ui';g.fillText('Fragments · autour des changements de volume',24,44);
    g.font='13px monospace';g.textAlign='center';[11,12,25,26].forEach((age,i)=>g.fillText(age+' t',140+(i+.5)*200,92));
    const boundaries=[];
    for(const [row,[part,cap,label]] of [['leftArm',3,'Bras G · SO'],['tail',4,'Queue · O']].entries())for(const [col,age] of [11,12,25,26].entries()){
     const body=bodyFor(part,cap),before=JSON.stringify(body);await decoded(body,age,false);
     cg.fillStyle='#26373b';cg.fillRect(0,0,178,270);
     for(const [dy,zoom] of [[112,2],[238,1]]){cg.save();cg.translate(89,dy-1);cg.scale(zoom,zoom);mod.drawWarriorRemains(cg,[body],age,sprites,false);cg.restore()}
     g.drawImage(cellCanvas,151+col*200,113+row*272);if(JSON.stringify(body)!==before)throw Error('Boundary draw mutated body');
     if(!col){g.textAlign='left';g.fillStyle='#d8e6de';g.font='600 14px system-ui';g.fillText(label,18,190+row*272)}
     boundaries.push({part,cap,age});
    }
    plates['transition-boundaries']=board.toDataURL();
    // Frozen age repeats must not move either the body or detached volume.
    const pauseChecks=[];
    for(const part of parts){const b=bodyFor(part,7);await decoded(b,17,false);const paint=()=>{warm.clearRect(0,0,300,150);warm.save();warm.translate(110,100);mod.drawWarriorRemains(warm,[b],17,sprites,false);warm.restore();return warm.canvas.toDataURL()};
     const before=JSON.stringify(b),one=paint(),two=paint();if(one!==two||JSON.stringify(b)!==before)throw Error('Paused fragment changed');pauseChecks.push(part);
    }
    const centroidChanges=[];
    if(trauma){
     const isolated=document.createElement('canvas');isolated.width=300;isolated.height=150;const ig=isolated.getContext('2d',{willReadFrequently:true});
     const proxy=new Proxy(warm,{get(target,key){
      if(key==='drawImage')return(...args)=>{if(args[0].src?.includes('/pieces/')){ig.setTransform(target.getTransform());ig.globalAlpha=target.globalAlpha;ig.drawImage(...args)}target.drawImage(...args)};
      const value=target[key];return typeof value==='function'?value.bind(target):value;
     },set(target,key,value){target[key]=value;return true}});
     function centroid(body,age){
      ig.setTransform(1,0,0,1,0,0);ig.clearRect(0,0,300,150);warm.save();warm.translate(110,90);mod.drawWarriorRemains(proxy,[body],age,sprites,false);warm.restore();
      const data=ig.getImageData(0,0,300,150).data;let weight=0,x=0,y=0;
      for(let py=0;py<150;py++)for(let px=0;px<300;px++){const a=data[(py*300+px)*4+3];weight+=a;x+=px*a;y+=py*a}
      if(!weight)throw Error('No detached alpha for centroid');return [x/weight,y/weight];
     }
     for(const part of parts)for(let cap=0;cap<8;cap++)for(const age of [12,26]){
      const b=bodyFor(part,cap),before=centroid(b,age-1),after=centroid(b,age),distance=Math.hypot(after[0]-before[0],after[1]-before[1]);
      centroidChanges.push({part,cap,age,before,after,distance});if(distance>5)throw Error('Detached alpha centroid jumped '+distance+' native px');
     }
    }
    const metrics=trauma?.warriorTraumaArtMetrics();if(trauma){trauma.clearWarriorTraumaArt();if(trauma.warriorTraumaArtMetrics().images!==0)throw Error('Trauma bank did not clear');}
    return {plates,rows,boundaries,centroidChanges,pauseChecks,metrics,peakBytes,peakImages};
   },phase);
   assert.equal(result.rows.length,560);assert.equal(result.pauseChecks.length,5);
   for(const [name,png] of Object.entries(result.plates))fs.writeFileSync(path.join(folder,name+'.png'),Buffer.from(png.split(',')[1],'base64'));
   const {plates,...report}=result;reports.push({phase,...report});await context.close();
  }
  fs.writeFileSync(prefix+'-render.json',JSON.stringify({browser:browser.version(),base,scope:'560 native/zoom cells per version: 5 parts × 8 caps × 7 stages × normal/reduced; frozen-age repeat checks; renderer does not mutate persisted bodies. Artistic review remains separate.',reports,errors},null,2)+'\n');
  assert.equal(reports[1].rows.filter((r,i)=>r.hash!==reports[0].rows[i].hash).length,560);
  for(const part of ['leftArm','rightArm','leftLeg','rightLeg','tail'])for(let cap=0;cap<8;cap++){
   const reduced=reports[1].rows.filter(r=>r.part===part&&r.cap===cap&&r.reduced);assert.equal(new Set(reduced.map(r=>r.hash)).size,1,'reduced effects freeze '+part+' / '+cap);
  }
  fs.writeFileSync(prefix+'-render.json',JSON.stringify({browser:browser.version(),base,scope:'560 native/zoom cells per version: 5 parts × 8 caps × 7 stages × normal/reduced; frozen-age repeat checks; renderer does not mutate persisted bodies. Artistic review remains separate.',reports,errors},null,2)+'\n');
  }
  const uiFolder=prefix+'-ui';fs.mkdirSync(uiFolder,{recursive:true});const uiReports=[];
  for(const [width,height] of [[1440,900],[390,844]]){
   const {context,page}=await open('after',{width,height});
   await page.addInitScript(()=>{localStorage.setItem('as-volume','0');localStorage.setItem('as-reduced-fx','0')});
   await page.goto('http://localhost:8176/prototype/galerie-creatures.html');await page.selectOption('#creature','warrior');
   await page.locator('#warrior-reduced').uncheck();let selections=0;
   for(const part of ['leftArm','rightArm','leftLeg','rightLeg','tail'])for(let cap=0;cap<8;cap++){
    await page.selectOption('#warrior-part',part);await page.selectOption('#warrior-heading',String(cap));
    await page.waitForFunction(()=>document.querySelector('#inspection-status').textContent.startsWith('Ancrage'));
    for(const [index,pose] of ['fall','tipping','buckling','collapse','landing','settling','grounded'].entries()){
     await page.selectOption('#pose',pose);assert.equal(Number(await page.locator('#warrior-time').inputValue()),[0,4,8,12,17,22,26][index]);selections++;
    }
   }
   await page.selectOption('#warrior-part','leftArm');await page.selectOption('#warrior-heading','7');await page.selectOption('#pose','landing');
   await page.waitForTimeout(250);await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:path.join(uiFolder,'gallery-'+width+'.png')});
   const regressions=await page.evaluate(async()=>{
    const {advanceTraumaClock,paintWarriorInspection}=await import('/prototype/warrior-inspection.mjs');
    const {warmWarriorTrauma}=await import('/prototype/warrior-trauma-art.mjs');
    const clocks=[60,90,120,144].map(hz=>{let age=0;for(let i=0;i<hz;i++)age=advanceTraumaClock(age,1000/hz);if(Math.abs(age-60)>1e-6)throw Error('Refresh-dependent trauma clock '+hz);return {hz,ticks:age}});
    const stage=document.querySelector('#specimen'),w=Math.round(stage.clientWidth),h=Math.round(stage.clientHeight),crops=[];
    for(const part of ['leftArm','leftLeg']){
     const art=warmWarriorTrauma(part,Math.PI/4);await Promise.all([art.body.decode(),art.pieces.decode()]);
     const large=new OffscreenCanvas(w+200,h+200),sheet=new OffscreenCanvas(556,298);
     const context=canvas=>{const ctx=canvas.getContext('2d');ctx.setTransform(1,0,0,1,100,100);return {ctx,w:canvas===large?w:356,h:canvas===large?h:98}};
     if(!paintWarriorInspection(large,sheet,context,{part,heading:Math.PI/4,age:26,reduced:false,zoom:3,showPivot:false}))throw Error('Missing crop regression atlas');
     const pixels=large.getContext('2d').getImageData(0,0,w+200,h+200).data;let outsidePixels=0;
     // The grid's 1px stroke deliberately straddles the canvas edge.
     for(let y=0;y<h+200;y++)for(let x=0;x<w+200;x++)if((x<99||x>w+100||y<99||y>h+100)&&pixels[(y*(w+200)+x)*4+3])outsidePixels++;
     if(outsidePixels)throw Error('Clipped gallery fragment '+part+' '+outsidePixels+' pixels');crops.push({part,heading:'SE',age:26,zoom:3,outsidePixels});
    }
    return {clocks,crops,canvas:[w,h]};
   });
   await page.locator('#play').click();await page.waitForFunction(()=>Number(document.querySelector('#warrior-time').value)>24);await page.locator('#play').click();
   const stopped=await page.locator('#warrior-time').inputValue();await page.waitForTimeout(350);assert.equal(await page.locator('#warrior-time').inputValue(),stopped);
   await page.locator('#play').click();await page.waitForFunction(old=>document.querySelector('#warrior-time').value!==old,stopped);await page.locator('#play').click();
   await page.locator('#warrior-reduced').check();await page.waitForTimeout(250);await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:path.join(uiFolder,'gallery-reduced-'+width+'.png')});
   const kill=await page.evaluate(async()=>{
    const {create,addEnemy,step,snapshot}=await import('/prototype/core.mjs'),{serializeRun,restoreRun,SAVE_KEY}=await import('/prototype/save.mjs');
    const {newProfile,PROFILE_KEY}=await import('/prototype/meta.mjs'),{newProgression}=await import('/prototype/progression.mjs');
    const profile=newProfile();profile.progression=newProgression(true);localStorage.setItem(PROFILE_KEY,JSON.stringify(profile));
    const run=create(149,'weapon_motion_tracker','mission_extract','marine');run.nextSpawn=1e9;
    const enemy=addEnemy(run,'warrior',run.p.x+65,run.p.y);enemy.hp=1;
    run.bullets.push({x:enemy.x-1,y:enemy.y,vx:60,vy:0,damage:8,life:2,sourceWeapon:'weapon_m41a'});step(run);
    if(run.warriorRemains.length!==1||!run.warriorRemains[0].sever)throw Error('Real projectile did not sever');
    const part=run.warriorRemains[0].sever.part,angle=run.warriorRemains[0].sever.angle;run.paused=true;
    const raw=serializeRun(run),resumed=restoreRun(raw);if(snapshot(resumed)!==snapshot(run))throw Error('Killed-run round trip changed');
    const frozen=snapshot(run);step(run);if(snapshot(run)!==frozen)throw Error('Paused core advanced trauma');
    localStorage.setItem(SAVE_KEY,raw);return {part,angle,kills:run.kills,acid:run.acid.length,drops:run.drops.length,key:SAVE_KEY,raw};
   });
   assert.equal(kill.kills,1);assert.equal(kill.acid,1);assert.equal(kill.drops,1);
   await page.goto('http://localhost:8176/prototype/index.html?contrat=mission_extract&reprendre=1');
   await page.waitForFunction(()=>document.querySelector('#save-status')?.textContent.includes('restaurée'));
   await page.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(x=>x.close());document.querySelector('#field-console').style.display='none'});
   await page.waitForTimeout(500);await page.screenshot({path:path.join(uiFolder,'survival-kill-'+width+'.png')});
   await page.keyboard.press('Escape');await page.evaluate(()=>document.querySelector('#field-console').style.display='');
   await page.locator('#pause').click();await page.locator('#save').click();
   const restored=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).run.warriorRemains[0].sever,kill.key);
   assert.deepEqual(restored,{part:kill.part,angle:kill.angle});
   await page.locator('#load').click();await page.waitForFunction(()=>document.querySelector('#save-status')?.textContent==='Partie restaurée.');
   await page.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(x=>x.close());document.querySelector('#field-console').style.display='none'});
   await page.waitForTimeout(200);await page.screenshot({path:path.join(uiFolder,'survival-restored-'+width+'.png')});
   const restoredTick=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).run.tick,kill.key);
   await page.keyboard.press('Escape');await page.waitForTimeout(650);
   await page.evaluate(()=>document.querySelector('#field-console').style.display='');await page.locator('#pause').click();await page.locator('#save').click();
   const continued=await page.evaluate(async key=>{
    const {warriorRemainsStage}=await import('/prototype/warrior.mjs'),run=JSON.parse(localStorage.getItem(key)).run,body=run.warriorRemains[0];
    return {tick:run.tick,age:run.tick-body.at,stage:warriorRemainsStage(run.tick-body.at),sever:body.sever};
   },kill.key);
   assert.ok(continued.tick>restoredTick);assert.equal(continued.stage,'grounded');assert.deepEqual(continued.sever,restored);
   await page.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(x=>x.close());document.querySelector('#field-console').style.display='none'});
   await page.screenshot({path:path.join(uiFolder,'survival-continued-'+width+'.png')});
   uiReports.push({width,height,selections,regressions,pauseResume:'PASS',reducedEffects:'PASS',realProjectileKill:{part:kill.part,angle:kill.angle,kills:kill.kills,acid:kill.acid,drops:kill.drops},restored,continued});await context.close();
  }
  assert.deepEqual(errors,[]);fs.writeFileSync(prefix+'-ui.json',JSON.stringify({browser:browser.version(),scope:'Synthetic lethal projectile fixtures through actual core.step; real UI save/load and gallery controls. No physical-device claim.',uiReports,errors},null,2)+'\n');
  console.log('PASS',process.argv.includes('--ui-only')?'UI checks (existing paired report retained)':'560 paired cells, 5 frozen-age checks/version,','560 gallery selections, pause/reduced controls, 2 real projectile kills and restored/continued survival UIs');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1;});
