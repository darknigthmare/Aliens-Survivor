// node scripts/test_warrior_reactions_v150.cjs <output> [baseline-commit]
// Current real component and engine; before uses the same inputs at the supplied
// Git snapshot. Full 360-combination sweep at three impact ages and three scales.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const out=process.argv[2],base=process.argv[3];assert.ok(out);if(base)assert.match(base,/^[a-f0-9]{7,40}$/);
(async()=>{
 fs.mkdirSync(out,{recursive:true});const spec=JSON.parse(fs.readFileSync('data/warrior-reactions-art.v150.json','utf8'));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'}),errors=[],httpErrors=[];
 async function routePage(page){
  page.on('pageerror',error=>errors.push(String(error)));page.on('response',response=>{if(response.status()>=400)httpErrors.push({status:response.status(),url:response.url()})});
  await page.route('**/*',route=>{
   const url=new URL(route.request().url()),file=url.pathname.slice(1);if(url.origin!=='http://localhost:8176')return route.abort();
   if(!file)return route.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8>'});
   if(!/^(prototype\/[a-z\d_.\/-]+\.(mjs|html|css|json|svg)|assets\/[a-z\d_.\/-]+\.(png|webp|wav|svg))$/i.test(file))return route.abort();
   const contentType=({'.mjs':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.wav':'audio/wav','.svg':'image/svg+xml'})[path.extname(file)];
   return base&&file.startsWith('prototype/')?route.fulfill({contentType,body:execFileSync('git',['show',base+':'+file])}):route.fulfill({path:file,contentType});
  });
 }
 try{
  const page=await browser.newPage();await routePage(page);await page.goto('http://localhost:8176/');
  const {pngs,...render}=await page.evaluate(async({spec,baseline})=>{
   const core=await import('/prototype/core.mjs'),{drawWarrior,loadWarriorSprites,warriorPose}=await import('/prototype/warrior.mjs');
   const trauma=await import('/prototype/warrior-trauma.mjs'),reaction=baseline?null:await import('/prototype/warrior-reactions.mjs');
   const check=(test,message)=>{if(!test)throw new Error(message)};
   const sprites=loadWarriorSprites();await Promise.all(Object.values(sprites).flatMap(bank=>Object.values(bank)).map(image=>image.decode()));
   const run=core.create(150,'weapon_motion_tracker'),enemy=core.addEnemy(run,'warrior',run.p.x+65,run.p.y);enemy.hp=100;run.nextSpawn=1e9;run.paused=true;
   function motion(pose,heading,facing){const m={...enemy.motion,heading,facing,stride:0,phase:'prowl',remaining:0};
    if(pose==='prowl_b')m.stride=core.WARRIOR.strideLength/4;if(pose==='prowl_c')m.stride=core.WARRIOR.strideLength/2;
    if(pose==='claw_lift'){m.phase='windup';m.remaining=core.WARRIOR.windupTicks}
    if(pose==='claw_ready'){m.phase='windup';m.remaining=core.WARRIOR.windupTicks-10}
    const elapsed={claw_strike:0,claw_sweep:core.WARRIOR.impactTicks,claw_retract:core.WARRIOR.impactTicks+8,claw_settle:core.WARRIOR.impactTicks+18};
    if(pose in elapsed){m.phase='recover';m.remaining=core.WARRIOR.recoverTicks-elapsed[pose]}return m;
   }
   function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
   function pixels(c){const p=c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,c.width,c.height).data;let hash=2166136261,x0=c.width,y0=c.height,x1=-1,y1=-1,count=0;
    for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){const i=(y*c.width+x)*4;for(let k=0;k<4;k++)hash=Math.imul(hash^p[i+k],16777619);if(p[i+3]){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);count++}}
    return{hash:hash>>>0,opaque:count,bounds:[x0,y0,x1,y1]};
   }
   function board(title,rows,w=96,h=96){const c=canvas(180+8*w+16,95+rows*h+28),g=c.getContext('2d');g.fillStyle='#0c191c';g.fillRect(0,0,c.width,c.height);g.fillStyle='#dbe8de';g.font='600 21px system-ui';g.fillText(title,18,30);g.font='12px monospace';g.fillStyle='#aacbbb';spec.directions.forEach((direction,i)=>g.fillText(direction,180+i*w+3,75));return{c,g,w,h}}
   const all=board('Guerrier · 360 combinaisons à la taille native',45),detail=Object.fromEntries(['prowl_a','claw_strike'].map(pose=>[pose,board('Guerrier · '+pose+' · trois réactions, huit caps',15,180,180)]));
   const records=[],bounds=[],zoomHashes=new Map();let peakImages=0,peakBytes=0,firstImage,firstHash,firstURL;
   if(reaction)reaction.clearWarriorReactions();
   const full=canvas(320,320),model=canvas(256,256);const ctx=full.getContext('2d',{willReadFrequently:true}),mg=model.getContext('2d',{willReadFrequently:true});
   const originalDraw=ctx.drawImage.bind(ctx);let imageCalls=[];ctx.drawImage=(...args)=>{imageCalls.push(args[0]);return originalDraw(...args)};
   for(const style of['native','zoom','pause'])for(let pi=0;pi<5;pi++)for(let ai=0;ai<9;ai++)for(let di=0;di<8;di++){
    const part=spec.parts[pi],pose=spec.poses[ai],direction=spec.directions[di],heading=di*Math.PI/4;enemy.motion=motion(pose,heading,direction);check(warriorPose(enemy.motion)===pose,'pose map '+pose);
    let art;if(reaction){art=reaction.warmWarriorReaction(part,pose,heading);await art.image.decode()}
    for(const age of[0,4,9]){
     run.tick=100;const impact=trauma.recordWarriorImpact(run,enemy,1,{x:enemy.x+20,y:enemy.y},'weapon_m41a');impact.part=part;run.tick=100+age;
     const before=JSON.stringify(enemy),state=core.snapshot(run);if(style==='pause'){core.step(run);check(core.snapshot(run)===state,'paused step changed simulation')}
     const scale=style==='native'?1:2.2;ctx.clearRect(0,0,320,320);imageCalls=[];ctx.save();ctx.translate(160,160);ctx.scale(scale,scale);ctx.translate(-enemy.x,-enemy.y);drawWarrior(ctx,enemy,sprites,run.tick);ctx.restore();
     check(imageCalls.length===1,'overlay or invisible enemy');if(art)check(imageCalls[0]===art.image,'reaction not selected');check(JSON.stringify(enemy)===before,'draw changed live motion');
     const image=pixels(full),key=[part,pose,direction,age].join('|');check(image.opaque>100,'empty live render');check(image.bounds[0]>0&&image.bounds[1]>0&&image.bounds[2]<319&&image.bounds[3]<319,'component tile clipping');
     if(style==='zoom')zoomHashes.set(key,image.hash);if(style==='pause')check(zoomHashes.get(key)===image.hash,'paused image differs');
     if(style==='native'){
      mg.clearRect(0,0,256,256);if(art){const f=art.info.frames[reaction.warriorReactionStage(age)];mg.drawImage(art.image,f.sx,f.sy,f.sw,f.sh,f.dx,f.dy,f.sw,f.sh)}else mg.drawImage(sprites[direction][pose],0,0,256,256);
      const pure=pixels(model);if(pi===0&&ai===0&&di===0&&age===0){firstImage=art?.image;firstURL=firstImage?.src;firstHash=pure.hash}
      bounds.push({part,pose,direction,age,sourceAlphaBounds:pure.bounds,modelHash:pure.hash});
      if(age===4){const row=pi*9+ai,x=180+di*all.w,y=95+row*all.h;all.g.drawImage(model,x+12,y+8,72,72);all.g.fillStyle='#b8d5c6';all.g.font='10px monospace';all.g.fillText(part+' / '+pose,8,y+46)}
      if(detail[pose]){const board=detail[pose],row=pi*3+[0,4,9].indexOf(age),x=180+di*board.w,y=95+row*board.h;board.g.drawImage(model,x+11,y+4,158.4,158.4);board.g.fillStyle='#b8d5c6';board.g.font='11px monospace';board.g.fillText(part+' / '+age+' t',8,y+80)}
     }
     const metrics=reaction?.warriorReactionMetrics();if(metrics){check(metrics.images<=128&&metrics.estimatedPixelBytes<=32*1024*1024,'reaction cache budget');peakImages=Math.max(peakImages,metrics.images);peakBytes=Math.max(peakBytes,metrics.estimatedPixelBytes)}
     records.push({style,part,pose,direction,age,...image,metrics});
    }
   }
   let eviction=null;
   if(reaction){
    check(firstImage.getAttribute('src')===null,'first reaction entry not evicted');const art=reaction.warmWarriorReaction('leftArm','prowl_a',0);await art.image.decode();check(art.image!==firstImage&&art.image.src===firstURL,'eviction reload URI changed');
    mg.clearRect(0,0,256,256);const f=art.info.frames[0];mg.drawImage(art.image,f.sx,f.sy,f.sw,f.sh,f.dx,f.dy,f.sw,f.sh);check(pixels(model).hash===firstHash,'pixels changed after eviction');eviction={src:firstURL,recreated:true,identicalPixels:true,metrics:reaction.warriorReactionMetrics()};
   }
   // The actual component must retain its old body for reduced/expired/fatal
   // impacts, independently from the gallery's reconstructed neutral atlas.
   const fallback=[];
   for(const pose of spec.poses)for(let di=0;di<8;di++)for(const kind of['reduced','expired','fatal']){
    enemy.hp=kind==='fatal'?1:100;enemy.motion=motion(pose,di*Math.PI/4,spec.directions[di]);run.tick=100;trauma.recordWarriorImpact(run,enemy,kind==='fatal'?8:1,{x:enemy.x+20,y:enemy.y},'weapon_m41a');imageCalls=[];ctx.clearRect(0,0,320,320);ctx.save();ctx.translate(160-enemy.x,160-enemy.y);drawWarrior(ctx,enemy,sprites,kind==='expired'?112:100,kind==='reduced');ctx.restore();
    check(imageCalls.length===1&&imageCalls[0]===sprites[spec.directions[di]][pose],'fallback overlay '+kind);fallback.push({pose,direction:spec.directions[di],kind,bodyDraws:imageCalls.length});
   }
   const pngs={'reaction-native-all.png':all.c.toDataURL(),...Object.fromEntries(Object.entries(detail).map(([pose,board])=>['reaction-zoom-'+pose+'.png',board.c.toDataURL()]))};
   return{records,bounds,fallback,peakImages,peakBytes,eviction,pngs};
  },{spec:{parts:spec.parts,poses:spec.poses,directions:spec.directions},baseline:!!base});
  assert.equal(render.records.length,3240);assert.equal(render.bounds.length,1080);assert.equal(render.fallback.length,216);
  for(const [name,png]of Object.entries(pngs))fs.writeFileSync(path.join(out,name),Buffer.from(png.split(',')[1],'base64'));
  const engine=await page.evaluate(async({baseline})=>{
   const check=(test,message)=>{if(!test)throw new Error(message)},core=await import('/prototype/core.mjs'),save=await import('/prototype/save.mjs'),trauma=await import('/prototype/warrior-trauma.mjs');
   const {drawWarrior,loadWarriorSprites}=await import('/prototype/warrior.mjs'),sprites=loadWarriorSprites();await Promise.all(Object.values(sprites).flatMap(bank=>Object.values(bank)).map(im=>im.decode()));
   const run=core.create(150,'weapon_motion_tracker');run.nextSpawn=1e9;const enemy=core.addEnemy(run,'warrior',run.p.x+65,run.p.y);enemy.hp=100;
   run.bullets.push({x:enemy.x-1,y:enemy.y,vx:60,vy:0,damage:8,life:2,sourceWeapon:'weapon_m41a'});core.step(run);check(enemy.hp===92&&run.kills===0&&run.acid.length===0,'real nonfatal projectile changed reward');check(!!trauma.warriorImpact(enemy,run.tick),'real hit has no presentation cue');
   const raw=save.serializeRun(run),restored=save.restoreRun(raw);check(save.serializeRun(restored)===raw,'save round trip');check(trauma.warriorImpact(restored.enemies[0],restored.tick)===null,'transient hit persisted');
   run.paused=true;const snapshot=core.snapshot(run);core.step(run);check(core.snapshot(run)===snapshot,'actual pause');run.paused=false;
   for(let i=0;i<13;i++){core.step(run);core.step(restored)}check(core.snapshot(run)===core.snapshot(restored),'continuation changed');
   const fatal=core.create(150,'weapon_motion_tracker');fatal.nextSpawn=1e9;const victim=core.addEnemy(fatal,'warrior',fatal.p.x+65,fatal.p.y);victim.hp=1;fatal.bullets.push({x:victim.x-1,y:victim.y,vx:60,vy:0,damage:8,life:2,sourceWeapon:'weapon_m41a'});core.step(fatal);check(fatal.kills===1&&fatal.warriorRemains.length===1,'fatal rewards/body changed');
   const world=await import('/prototype/world-engine.mjs'),{hadley}=await import('/prototype/world-hadley.mjs'),worldRows=[];
   for(const hz of[30,60]){
    const state=world.beginWorld(hadley);state.enemies.forEach(e=>e.hp=0);state.time=1.2;state.tick=7;const target=state.enemies.find(e=>e.zone===state.zone&&e.kind==='warrior');Object.assign(target,{x:state.player.x+8,y:state.player.y,hp:100});
    state.shots.push({x:target.x-1,y:target.y,vx:60,vy:0,damage:8,life:1});world.stepWorld(hadley,state,{},1/hz);check(target.hp===92&&state.kills===0,'world projectile did not apply exactly 8 damage');
    const tick=Math.floor(state.time*60),hit=trauma.warriorImpact(target,tick);if(!baseline)check(!!hit,'world sixty-Hz presentation cue missing');check(!!world.decodeWorld(world.encodeWorld(state),hadley),'world save rejected');
    worldRows.push({hz,tick:state.tick,presentationTick:tick,hp:target.hp,cue:!!hit,kind:target.kind,motion:structuredClone(target.motion)});
   }
   return{realNonfatalHp:92,kills:0,acid:0,actualPause:true,saveNeutralReset:true,deterministicContinuationTicks:13,fatalKills:fatal.kills,fatalBodies:fatal.warriorRemains.length,worldProjectiles:worldRows};
  },{baseline:!!base});
  const gallery=[];
  if(!base)for(const [width,height]of[[1440,900],[390,844],[844,390]]){
   const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'}),ui=await context.newPage(),requested=[];await routePage(ui);ui.on('request',request=>requested.push(request.url()));
   await ui.goto('http://localhost:8176/prototype/galerie-creatures.html');await ui.selectOption('#creature','warrior');await ui.selectOption('#warrior-mode','reaction');await ui.locator('#warrior-reduced').uncheck();
   const settle=async()=>{await ui.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));await ui.waitForFunction(()=>document.querySelector('#inspection-status').textContent.startsWith('Ancrage'))};
   const hash=()=>ui.locator('#specimen').evaluate(c=>{const p=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let h=2166136261;for(let i=0;i<p.length;i+=4)h=Math.imul(h^p[i]^p[i+1]^p[i+2]^p[i+3],16777619);return h>>>0});
   const cases=[];
   for(const part of spec.parts)for(let cap=0;cap<8;cap++)for(const age of[0,4,9,12]){
    await ui.selectOption('#warrior-part',part);await ui.selectOption('#warrior-heading',String(cap));await ui.locator('#warrior-time').fill(String(age));await settle();cases.push({part,cap,age,hash:await hash()});
   }
   for(const pose of spec.poses){await ui.selectOption('#warrior-live-pose',pose);await ui.locator('#warrior-time').fill('4');await settle();cases.push({pose,age:4,hash:await hash()})}
   const still=await ui.locator('#warrior-time').inputValue(),pixels=await hash();await ui.waitForTimeout(140);assert.equal(await ui.locator('#warrior-time').inputValue(),still);assert.equal(await hash(),pixels);
   await ui.locator('#play').click();await ui.waitForTimeout(240);await ui.locator('#play').click();assert.ok(Number(await ui.locator('#warrior-time').inputValue())!==Number(still));
   await ui.locator('#warrior-reduced').check();const reducedHashes=[];for(const age of[0,4,9,12]){await ui.locator('#warrior-time').fill(String(age));await settle();reducedHashes.push(await hash())}assert.equal(new Set(reducedHashes).size,1);
   assert.ok(await ui.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.ok(!requested.some(url=>/\/(core|warrior)\.mjs$/.test(url)));assert.ok(!requested.some(url=>/aliens_1986\/(prowl_|claw_)/.test(url)));
   await ui.locator('#warrior-reduced').uncheck();await ui.locator('#warrior-time').fill('4');await settle();await ui.locator('#specimen').scrollIntoViewIfNeeded();await ui.screenshot({path:path.join(out,'reaction-gallery-'+width+'.png')});
   gallery.push({width,height,cases,pauseStable:true,playAdvances:true,reducedNeutral:true,noCoreOrActive72Imports:true,viewport:await ui.locator('#specimen').evaluate(c=>({w:c.clientWidth,h:c.clientHeight,zoom:Number(document.querySelector('#zoom').value)}))});await context.close();
  }
  assert.deepEqual(errors,[]);assert.deepEqual(httpErrors,[]);
  fs.writeFileSync(path.join(out,'warrior-reactions-v150.json'),JSON.stringify({browser:browser.version(),base:base||null,scope:'Prepared region selectors cover all geometry; real components, projectiles, pause and saves are exercised separately. No physical-device or GPU-memory claim.',render,engine,gallery,errors,httpErrors},null,2)+'\n');
  console.log('PASS 3240 rendered choices, 216 fallback checks, real core/World hits, save/pause and',gallery.length,'gallery formats');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1;});
