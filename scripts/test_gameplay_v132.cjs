// v1.32 browser acceptance. Build and serve the public game, then:
// node scripts/test_gameplay_v132.cjs [origin] [chromium]
// Fresh synthetic profiles only. Original gameplay protocols, never film statistics,
// personal storage, a physical-controller approval, an artistic 1:1 gate or an FPS test.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const origin=process.argv[2]||'http://127.0.0.1:8765';
const report={version:'1.32',date:new Date().toISOString(),scope:'Fresh local fixtures, real UI save/resume and real Canvas; no artistic or balance approval',results:[],limits:[
 'Ranks, evolved flags, stationary durable actors and positioned timers are explicit synthetic fixtures.',
 'Tactical thresholds also use short public-core probes inside the browser; these are distinguished from live UI ticks.',
 'Expedition, world radar and offline checks belong to the separate navigation acceptance.',
 'No FPS benchmark, physical controller, human playtest or artistic 1:1 approval.'
]};
const observe=page=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))errors.push(r.status()+' '+r.url());});
 page.on('requestfailed',r=>{if(!r.url().endsWith('favicon.ico'))errors.push(r.url()+' '+r.failure()?.errorText);});return errors;
};
async function go(page,query=''){await page.goto(origin+'/prototype/index.html'+query);await page.waitForLoadState('networkidle');}
async function saved(page){return page.evaluate(async()=>{const {SAVE_KEY}=await import(new URL('./save.mjs',location.href));return JSON.parse(localStorage.getItem(SAVE_KEY));});}
async function savePaused(page){
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>{
  if(!document.querySelector('#field-console').open)document.querySelector('#pause').click();
  requestAnimationFrame(resolve);
 })));
 await page.locator('#save').waitFor({state:'visible'});await page.locator('#save').click();return saved(page);
}
async function resume(page){await page.locator('#resume').click();await page.waitForFunction(()=>!document.querySelector('#field-console').open);}
async function oneFrameThenPause(page){
 await page.evaluate(()=>new Promise(resolve=>{
  document.querySelector('#resume').click();requestAnimationFrame(()=>{document.querySelector('#pause').click();resolve();});
 }));await page.locator('#save').waitFor({state:'visible'});
}
async function capture(page,kind,width,height){const path=`/tmp/gameplay-v132-${kind}-${width}x${height}.png`;await page.screenshot({path});return path;}
async function inside(page,selector,width,height){
 const box=await page.locator(selector).boundingBox();assert.ok(box&&box.x>=0&&box.y>=0&&box.x+box.width<=width+1&&box.y+box.height<=height+1,selector+' outside viewport: '+JSON.stringify(box));
 assert.ok(await page.locator(selector).evaluate(el=>el.scrollWidth<=el.clientWidth+1),selector+' horizontal overflow');
}
function canvasProbe(){
 window.__qaPaint={empLinks:0,maxEmpLinksPerFrame:0,shieldLabels:[],maxStrikeMarkers:0};
 const states=new WeakMap(),proto=CanvasRenderingContext2D.prototype;
 const state=ctx=>{if(!states.has(ctx))states.set(ctx,{arc:false,lines:0,links:0,strikes:0});return states.get(ctx);};
 for(const name of ['beginPath','lineTo','arc','fillRect','stroke','fillText']){
  const original=proto[name];proto[name]=function(...args){
   if(this.canvas.id==='game'){
    const p=state(this),qa=window.__qaPaint;
    if(name==='beginPath'){p.arc=false;p.lines=0;}
    if(name==='lineTo')p.lines++;
    if(name==='arc')p.arc=true;
    if(name==='fillRect'&&args[0]===0&&args[1]===0&&args[2]>=this.canvas.width&&args[3]>=this.canvas.height){p.links=0;p.strikes=0;}
    if(name==='stroke'&&this.strokeStyle==='#a3d9ff'&&p.lines&&!p.arc){qa.empLinks++;p.links++;qa.maxEmpLinksPerFrame=Math.max(qa.maxEmpLinksPerFrame,p.links);}
    if(name==='stroke'&&this.strokeStyle==='#e6a765'&&p.arc){p.strikes++;qa.maxStrikeMarkers=Math.max(qa.maxStrikeMarkers,p.strikes);}
    if(name==='fillText'&&String(args[0]).startsWith('ANTI-ACIDE ')&&!qa.shieldLabels.includes(String(args[0])))qa.shieldLabels.push(String(args[0]));
   }
   return original.apply(this,args);
  };
 }
}
async function install(page,kind,args={}){
 const detail=await page.evaluate(async({kind,args})=>{
  const core=await import(new URL('./core.mjs',location.href)),save=await import(new URL('./save.mjs',location.href));
  const make=(weapon='weapon_m41a')=>{const s=core.create(13232,weapon,'mission_extract','marine');s.nextSpawn=1e9;s.enemies=[];return s;};
  const rank=(s,id,n)=>{for(let i=0;i<n;i++)if(!core.raisePassive(s,id))throw Error('fixture passive '+id);};
  const support=(s,id,affinity=3)=>{if(!core.equipWeapon(s,id))throw Error('fixture slot '+id);const w=s.supportWeapons.find(w=>w.weaponId===id);w.rank=8;w.evolved=true;rank(s,core.WEAPON_DEFS[id].passive,affinity);return w;};
  const actor=(s,type,x,y=0,hp=10000)=>{const e=core.addEnemy(s,type,s.p.x+x,s.p.y+y);if(!e)throw Error('fixture footprint '+type);e.speed=0;e.hp=hp;return e;};
  let s,info={kind};
  if(kind==='targeting'){
   s=make();const a=actor(s,'warrior',100),b=actor(s,'warrior',130,30);core.step(s);
   a.x=s.p.x+145;b.x=s.p.x+90;s.p.cooldown=0;core.step(s);
   if(s.p.aimLock.id!==a.id)throw Error('fixture hysteresis');
   info={...info,retained:a.id,nearer:b.id,until:s.p.aimLock.until};
   if(args.priority){const e=actor(s,'hugger',80,20,1000);e.motion.phase='coil';e.motion.remaining=20;s.p.cooldown=0;core.step(s);if(s.p.aimLock.id!==e.id)throw Error('fixture parasite priority');info.priority=e.id;}
  }else if(kind==='smartgun'){
   s=make('weapon_m56');s.evolved=true;rank(s,'passive_stabilizer',3);
   info.targets=[[100,0],[120,45],[145,-35],[160,30]].map(([x,y])=>actor(s,'warrior',x,y).id);core.step(s);
  }else if(kind==='sentries'){
   s=make();s.p.reload=9999;support(s,'weapon_sentry',args.third?5:3);
   if(args.third&&!core.deploy(s))throw Error('fixture third sentry base');
   actor(s,'warrior',100);core.step(s);
   if(s.sentries.length!==(args.third?3:2))throw Error('fixture sentry network');
   if(args.third)s.sentries[0].corrosionTicks=45;
   info={...info,channels:s.sentries.map(t=>t.channel),integrity:args.third?75:100};
  }else if(kind==='mines'){
   s=make();s.p.reload=9999;support(s,'weapon_mines');core.step(s);
   if(s.mines.length)throw Error('stationary fixture seeded a mine');info={...info,x:s.p.x,y:s.p.y,ammo:s.supportWeapons[0].ammo};
  }else if(kind==='apc'){
   s=make();s.p.reload=9999;support(s,'weapon_apc_support');
   for(const x of [70,126,182])actor(s,'warrior',x);core.step(s);
   if(s.strikes.length!==3)throw Error('fixture three-strike barrage');info={...info,strikes:s.strikes.map(m=>({x:m.x,y:m.y,at:m.at})),hp:s.enemies.map(e=>e.hp)};
  }else if(kind==='emp'){
   s=make();s.p.reload=9999;support(s,'weapon_em_pulse');
   for(const [x,y]of [[-90,-50],[-60,30],[20,60],[80,10],[50,-65],[110,100]])actor(s,'security_synth',x,y,1000);
   const xeno=actor(s,'warrior',-100,100,1000);core.step(s);
   info={...info,stunned:s.enemies.filter(e=>e.stunUntil>s.tick).map(e=>e.id),links:s.effects.filter(e=>e.kind==='emp_chain').length,xeno:xeno.id};
   if(info.stunned.length!==5||info.links!==4||xeno.stunUntil)throw Error('fixture EMP chain');
  }else if(kind==='neutralizer'){
   s=make();s.p.reload=9999;const slot=support(s,'weapon_acid_neutralizer');
   s.acid.push({x:s.p.x+10,y:s.p.y,r:12,until:1000});core.step(s);slot.cooldown=9999;
   if(s.acid.length||s.acidShieldUntil-s.tick!==120)throw Error('fixture purge/shield');
   s.enemyShots.push({x:s.p.x,y:s.p.y,vx:0,vy:0,life:5,damage:9,kind:'gland_acid'});info={...info,remaining:120,hp:s.p.hp};
  }else if(kind==='pistol'){
   s=make('weapon_pistol');s.evolved=true;s.p.cooldown=2;
   const decoy=actor(s,'warrior',30),attacker=actor(s,'warrior',0,55,1000);
   attacker.motion={...attacker.motion,phase:'windup',remaining:1,heading:-Math.PI/2};core.step(s);
   if(s.p.counterfire?.[0]?.enemyId!==attacker.id)throw Error('fixture contact FIFO is not integrated');
   info={...info,attacker:attacker.id,decoy:decoy.id,ammo:s.p.ammo,queue:structuredClone(s.p.counterfire),at:s.tick};
  }else if(kind==='panel'){
   s=make('weapon_pistol');s.p.rank=8;rank(s,'passive_precision',3);
   for(const id of ['weapon_sentry','weapon_em_pulse','weapon_acid_neutralizer','weapon_mines','weapon_apc_support']){support(s,id);s.supportWeapons.at(-1).evolved=false;}
   s.chests.push({x:s.p.x+44,y:s.p.y,kind:'elite'});if(!core.evolve(s)||!s.pendingChest)throw Error('fixture protocol choice panel');
  }else throw Error('Unknown fixture '+kind);
  s.paused=kind!=='panel';const raw=save.serializeRun(s);save.restoreRun(raw);localStorage.setItem(save.SAVE_KEY,raw);return info;
 },{kind,args});
 await go(page,'?contrat=mission_extract&reprendre=1');
 await page.locator(kind==='panel'?'.rank-panel':'#resume').waitFor({state:'visible'});return detail;
}
async function menus(page,width,height){
 await go(page);await inside(page,'#field-console',width,height);
 await page.selectOption('#mission','mission_extract');await page.selectOption('#loadout','weapon_pistol');await page.locator('#restart').click();
 await page.waitForFunction(()=>!document.querySelector('#field-console').open);const before=await savePaused(page);assert.equal(before.run.weaponId,'weapon_pistol');
 for(const screen of ['controls','settings']){await page.locator(`[data-screen="${screen}"]:visible`).click();await inside(page,'#field-console',width,height);await page.locator('#console-back').click();}
 const image=await capture(page,'menu',width,height);await page.locator('#load').click();await page.waitForFunction(()=>document.querySelector('#save-status').textContent.includes('restaurée'));
 const after=await savePaused(page);assert.equal(after.run.tick,before.run.tick);assert.equal(after.run.seed,before.run.seed);
 return {deployment:true,controlsAndSettings:true,uiSaveAndResume:true,capture:image};
}
async function panels(page,width,height){
 await install(page,'panel');await inside(page,'.rank-panel',width,height);
 for(const id of ['#chest-next','#chest-cancel'])await inside(page,id,width,height);
 const first=await page.locator('#choices button').evaluateAll(nodes=>nodes.map(n=>n.dataset.offer));
 await page.locator('#chest-next').click();await page.waitForFunction(ids=>Array.from(document.querySelectorAll('#choices button'),n=>n.dataset.offer).some(id=>!ids.includes(id)),first);
 const second=await page.locator('#choices button').evaluateAll(nodes=>nodes.map(n=>n.dataset.offer));assert.equal(new Set([...first,...second]).size,6);
 assert.match(await page.locator('#choices').textContent(),/2 s/);const image=await capture(page,'protocols',width,height);
 await page.locator('#chest-cancel').click();await page.locator('.rank-panel').waitFor({state:'hidden'});const back=await savePaused(page);assert.equal(back.run.chests.length,1);assert.equal(back.run.pendingChest,null);
 return {sixProtocols:true,pagination:true,cancelPreservesChest:true,utilityText:true,capture:image};
}
async function targeting(page,width,height){
 const held=await install(page,'targeting');await oneFrameThenPause(page);let run=(await savePaused(page)).run;assert.ok(run.tick<held.until,'observe lock before its real 15-tick expiry');assert.equal(run.p.aimLock.id,held.retained);
 await page.locator('#load').click();await page.waitForFunction(()=>document.querySelector('#save-status').textContent.includes('restaurée'));run=(await savePaused(page)).run;assert.equal(run.p.aimLock.id,held.retained);
 const priority=await install(page,'targeting',{priority:true});await resume(page);const image=await capture(page,'priority',width,height);run=(await savePaused(page)).run;assert.equal(run.p.aimLock.id,priority.priority);
 const thresholds=await page.evaluate(async()=>{
  const core=await import(new URL('./core.mjs',location.href));
  const rows=[];
  for(const evolved of [false,true]){
   const s=core.create(132,'weapon_m56','mission_extract');s.enemies=[];s.nextSpawn=1e9;s.evolved=evolved;for(let i=0;i<3;i++)core.raisePassive(s,'passive_stabilizer');
   const targets=[[100,0],[120,45],[145,-35],[160,30]].map(([x,y])=>{const e=core.addEnemy(s,'warrior',s.p.x+x,s.p.y+y);e.hp=10000;e.speed=0;return e.id;});
   const selected=[];for(let i=0;i<4;i++){s.p.cooldown=0;core.step(s);selected.push(s.p.smartgunTarget);}rows.push({evolved,targets,selected});
  }
  const p=core.create(132,'weapon_pistol','mission_extract');p.enemies=[];p.nextSpawn=1e9;for(let i=0;i<3;i++)core.raisePassive(p,'passive_precision');const e=core.addEnemy(p,'warrior',p.p.x+350,p.p.y);e.speed=0;core.step(p);
  return {rows,precision:{bullets:p.bullets.length,pierce:p.bullets[0]?.pierce,life:p.bullets[0]?.life,targetDistance:350}};
 });
 for(const r of thresholds.rows)assert.deepEqual(r.selected,r.evolved?r.targets:[r.targets[0],r.targets[1],r.targets[0],r.targets[1]]);
 assert.equal(thresholds.precision.bullets,1);assert.equal(thresholds.precision.pierce,1);
 await install(page,'smartgun');await resume(page);await page.waitForTimeout(220);await capture(page,'smartgun',width,height);const smart=(await savePaused(page)).run;assert.ok(smart.p.smartgunTarget);assert.ok(smart.p.ammo<smart.p.mag);
 return {priorityParasite:true,stableLock:true,lockObservation:'UI resumed and paused after one animation frame, within the original 15-tick lock',saveAndResume:true,thresholdMethod:'short public-core probes in browser, forced cooldown=0 for four M56 shots',thresholds,capture:image};
}
async function sentries(page,width,height){
 await install(page,'sentries');await resume(page);await page.waitForTimeout(80);assert.equal(await page.locator('.sentry-channel').count(),2);let run=(await savePaused(page)).run;
 assert.deepEqual(run.sentries.map(t=>t.channel),['A','B']);assert.ok(run.sentries.every(t=>t.ammo<45));
 await install(page,'sentries',{third:true});await resume(page);await page.waitForTimeout(80);await inside(page,'#sentry-monitor',width,height);
 assert.equal(await page.locator('.sentry-channel').count(),3);assert.equal(await page.getByLabel('Sentinelle C',{exact:true}).count(),1);assert.match(await page.locator('#sentry-channels').textContent(),/INTÉGRITÉ 75 %/);
 const image=await capture(page,'sentries',width,height);run=(await savePaused(page)).run;assert.deepEqual(run.sentries.map(t=>t.channel),['A','B','C']);assert.equal(run.sentries[0].corrosionTicks,45);
 await page.locator('#load').click();await page.waitForFunction(()=>document.querySelectorAll('.sentry-channel').length===3);assert.equal((await savePaused(page)).run.sentries[0].corrosionTicks,45);
 return {crossfirePair:true,circuits5ThirdChannel:true,priorWearPreserved:true,integrityDisplayed:75,saveAndResume:true,capture:image};
}
async function mines(page,width,height){
 const fixture=await install(page,'mines');assert.equal((await saved(page)).run.mines.length,0);await resume(page);await page.waitForTimeout(80);
 await page.keyboard.down('ArrowRight');await page.waitForTimeout(200);await page.keyboard.up('ArrowRight');const image=await capture(page,'mines',width,height);const run=(await savePaused(page)).run;
 assert.ok(run.p.x>fixture.x);assert.ok(run.mines.length>0);assert.ok(run.supportWeapons[0].ammo<fixture.ammo);
 return {stationaryDoesNotSeed:true,liveMovementSeeds:true,noTargetRequired:true,capture:image};
}
async function apc(page,width,height){
 const fixture=await install(page,'apc');assert.equal(fixture.strikes.length,3);assert.equal(fixture.strikes[1].at-fixture.strikes[0].at,15);assert.equal(fixture.strikes[2].at-fixture.strikes[1].at,15);
 await resume(page);const image=await capture(page,'apc',width,height);assert.ok(await page.evaluate(()=>window.__qaPaint.maxStrikeMarkers>=3));let run=(await savePaused(page)).run;assert.equal(run.strikes.length,3);
 await page.locator('#load').click();await resume(page);await page.waitForTimeout(2200);run=(await savePaused(page)).run;assert.equal(run.strikes.length,0);assert.ok(run.enemies.some((e,i)=>e.hp<fixture.hp[i]));
 return {threeTimedImpacts:true,threeCanvasMarkers:true,saveAndResume:true,liveImpacts:true,capture:image};
}
async function emp(page,width,height){
 const fixture=await install(page,'emp');assert.equal(fixture.stunned.length,5);assert.equal(fixture.links,4);await resume(page);
 await page.waitForFunction(()=>window.__qaPaint.maxEmpLinksPerFrame===4);const image=await capture(page,'emp',width,height);const paint=await page.evaluate(()=>window.__qaPaint),run=(await savePaused(page)).run;
 assert.ok(run.enemies.filter(e=>e.type==='security_synth'&&e.stunUntil>run.tick).length===5);assert.equal(run.enemies.find(e=>e.id===fixture.xeno).stunUntil,undefined);
 return {fiveSyntheticTargets:true,fourLinksInOneRealCanvasFrame:true,chainPathsPainted:paint.empLinks,xenoUnaffected:true,capture:image};
}
async function neutralizer(page,width,height){
 const fixture=await install(page,'neutralizer');await resume(page);await page.waitForFunction(()=>window.__qaPaint.shieldLabels.includes('ANTI-ACIDE 2 s'));
 const image=await capture(page,'shield',width,height);let run=(await savePaused(page)).run;assert.equal(run.p.hp,fixture.hp);assert.ok(run.acidShieldUntil>run.tick);
 const remaining=run.acidShieldUntil-run.tick,tick=run.tick;await page.waitForTimeout(150);run=(await savePaused(page)).run;assert.equal(run.tick,tick);assert.equal(run.acidShieldUntil-run.tick,remaining);
 await page.locator('#load').click();await resume(page);await page.waitForTimeout(2200);run=(await savePaused(page)).run;assert.equal(run.acidShieldUntil,0);
 return {successfulPurge:true,shieldTicks:120,acidShotBlocked:true,realCanvasLabel:'ANTI-ACIDE 2 s',pauseFrozen:true,saveAndResume:true,liveExpiry:true,capture:image};
}
async function pistol(page,width,height){
 const fixture=await install(page,'pistol');const before=(await saved(page)).run;assert.equal(before.p.counterfire[0].enemyId,fixture.attacker);
 await oneFrameThenPause(page);const run=(await savePaused(page)).run;
 assert.equal(run.p.ammo,fixture.ammo-1);assert.ok(!run.p.counterfire?.length);assert.ok(Math.sin(run.p.angle)>.9,'FIFO must aim at contact attacker instead of closer decoy');
 await resume(page);const image=await capture(page,'pistol',width,height);await savePaused(page);
 return {savedContactQueue:true,nearerDecoyBypassed:true,oneCounterShot:true,queueConsumed:true,capture:image};
}
module.exports={go,observe,canvasProbe,install,menus,panels,targeting,sentries,mines,apc,emp,neutralizer,pistol};
if(require.main===module)(async()=>{
 const browser=await chromium.launch({executablePath:process.argv[3]||undefined,headless:true});report.browser=browser.version();
 try{for(const [width,height]of [[1440,900],[390,844],[844,390]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<900,reducedMotion:'reduce'});await context.addInitScript(canvasProbe);
  const page=await context.newPage();page.setDefaultTimeout(10000);const row={viewport:[width,height],hasTouch:width<900,errors:observe(page)};report.results.push(row);
  try{for(const [name,check]of Object.entries({menus,panels,targeting,sentries,mines,apc,emp,neutralizer,pistol})){
   try{row[name]=await check(page,width,height);console.error(width+'x'+height+' '+name+' PASS');}catch(error){row.failures??=[];row.failures.push({check:name,error:error.stack});console.error(width+'x'+height+' '+name+' FAIL: '+error.message);}
  }}finally{await context.close();}
 }}finally{await browser.close();}
 assert.ok(report.results.every(row=>!row.errors.length&&!row.failures?.length),'acceptance failures recorded below');report.status='PASS';console.log(JSON.stringify(report,null,2));
})().catch(error=>{report.status='FAIL';report.failure=error.stack;console.log(JSON.stringify(report,null,2));process.exitCode=1;});
