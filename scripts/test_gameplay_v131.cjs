// BL-COH-50..60 browser acceptance. Serve the built public game locally, then:
// node scripts/test_gameplay_v131.cjs [origin] [chromium]
// All profiles and runs are fresh synthetic fixtures. Positioned timers are explicitly
// distinguished from real elapsed play; no personal storage, protected media or FPS claim.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const origin=process.argv[2]||'http://127.0.0.1:8765';
const HUNT='mission_hunt_lv426';
const report={version:'1.31',date:new Date().toISOString(),scope:'Fresh local fixtures and UI acceptance, not human balance or artistic approval',results:[]};

function observe(page){
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))errors.push(r.status()+' '+r.url());});
 page.on('requestfailed',r=>{if(!r.url().endsWith('favicon.ico'))errors.push('requestfailed '+r.url()+' '+r.failure()?.errorText);});
 return errors;
}
async function go(page,query=''){
 await page.goto(origin+'/prototype/index.html'+query);await page.waitForLoadState('networkidle');
}
async function readSaved(page){return page.evaluate(async()=>{
 const {SAVE_KEY}=await import(new URL('./save.mjs',location.href));return JSON.parse(localStorage.getItem(SAVE_KEY));
});}
async function savePaused(page){
 if(!await page.locator('#save').isVisible())await page.locator('#pause').click();
 await page.locator('#save').click();return readSaved(page);
}
async function resume(page){await page.locator('#resume').click();await page.waitForFunction(()=>!document.querySelector('#field-console').open);}
async function statusClearOfControls(page){
 const conflicts=await page.evaluate(()=>{
  if(!document.body.classList.contains('show-controls'))return [];
  const notice=document.querySelector('#status').getBoundingClientRect();
  return Array.from(document.querySelectorAll('.touch-deck button')).filter(button=>{
   const b=button.getBoundingClientRect();return b.width&&b.height&&notice.left<b.right&&notice.right>b.left&&notice.top<b.bottom&&notice.bottom>b.top;
  }).map(button=>button.textContent.trim());
 });assert.deepEqual(conflicts,[],'gameplay notice overlaps touch controls');
}
async function install(page,kind,args={}){
 const fixture=await page.evaluate(async({kind,args})=>{
  const core=await import(new URL('./core.mjs',location.href));
  const save=await import(new URL('./save.mjs',location.href));
  const make=(weapon='weapon_motion_tracker',mission='mission_extract')=>{
   const s=core.create(13131,weapon,mission,'marine');s.enemies=[];s.nextSpawn=1e9;return s;
  };
  let s,detail={kind};
  if(kind==='grip'){
   s=make();const {attachHugger}=await import(new URL('./hugger-grab.mjs',location.href));
   const e=core.addEnemy(s,'hugger',s.p.x+30,s.p.y);if(!attachHugger(s,e))throw Error('attachment fixture failed');
   detail={...detail,x:s.p.x,y:s.p.y};
  }else if(kind==='huntEscape'){
   const {NEST}=await import(new URL('./queen-site.mjs',location.href));
   s=make('weapon_m41a','mission_hunt_lv426');Object.assign(s.p,NEST.call);core.step(s,{interact:true});
   s.tick=s.queen.phaseAt-1;core.step(s);s.tick=s.queen.phaseAt-1;core.step(s);
   if(s.queen.phase!=='escape'||s.queen.deadline-s.tick!==5*60*60)throw Error('Hunt escape transition fixture');
   detail={...detail,deadline:s.queen.deadline,tick:s.tick};
  }else if(kind==='evolutions'){
   s=make('weapon_m41a');
   for(const id of ['weapon_m56','weapon_m240','weapon_grenades','weapon_flare'])if(!core.equipWeapon(s,id))throw Error('evolution fixture slots');
   s.p.rank=8;s.evolved=true;for(const w of s.supportWeapons){w.rank=8;w.evolved=true;}
   for(const id of [s.weaponId,...s.supportWeapons.map(w=>w.weaponId)].map(id=>core.WEAPON_DEFS[id].passive))for(let n=0;n<3;n++)if(!core.raisePassive(s,id))throw Error('evolution fixture passive');
   for(const [x,y] of [[110,0],[140,50],[170,-40]]){const e=core.addEnemy(s,'warrior',s.p.x+x,s.p.y+y);if(!e)throw Error('evolution fixture actor');e.hp=5000;e.speed=0;}
  }else if(kind==='bossGround'){
   s=make();s.chests.push({x:s.p.x+85,y:s.p.y,kind:'boss'});
  }else if(kind==='sensor'){
   const sensing=await import(new URL('./sensing.mjs',location.href));
   s=make(args.equipped===false?'weapon_m41a':'weapon_motion_tracker');s.tick=100;s.p.marineHeading=0;
   if(args.dark)s.rules.directives=['panne'];
   s.radarUntil=args.equipped===false?0:s.tick+600;s.radarRange=args.equipped===false?0:500;
   for(const [type,offset,vx] of [['warrior',100,-1],['warrior',-100,1],['warrior',450,-1],['egg',200,0]]){
    const e=core.addEnemy(s,type,s.p.x+offset,s.p.y);if(!e)throw Error('sensor actor footprint');
    e.sensorMotion={tick:s.tick,vx,vy:0};
   }
   if(args.flare)s.zones.push({x:s.p.x+450,y:s.p.y,r:36,damage:0,kind:'flare',lightRadius:100,until:s.tick+600,nextTick:s.tick+600});
   const scan=sensing.sensorScan(s,(a,b)=>core.clearLine(s.grid,a,b));
   detail={...detail,available:scan.available,range:scan.range,darkRange:scan.darkRange,contacts:scan.contacts.map(e=>({id:e.id,forward:e.forward,distance:e.distance}))};
  }else if(kind==='hold'){
   s=make();s.tick=360*60;s.bossSpawned=true;s.bossDefeated=true;s.terminal.activated=true;
   Object.assign(s.p,s.exit);s.extractionHold=args.progress??-1;
   if(args.grip){const {attachHugger}=await import(new URL('./hugger-grab.mjs',location.href));attachHugger(s,core.addEnemy(s,'hugger',s.p.x+30,s.p.y));}
   detail={...detail,x:s.p.x,y:s.p.y,progress:s.extractionHold};
  }else if(kind==='door'){
   const {DOOR_PRESSURE}=await import(new URL('./door-pressure.mjs',location.href));
   s=make();const d=core.sceneOf(s).doors[0],c=core.doorCenter(d),vertical=d.h>d.w;
   Object.assign(s.p,vertical?{x:d.x*32-16,y:c.y}:{x:c.x,y:d.y*32-16});
   if(!core.toggleDoor(s,d.id))throw Error('door fixture close');
   const at=vertical?{x:(d.x+d.w)*32+16,y:c.y}:{x:c.x,y:(d.y+d.h)*32+16};
   if(!core.addEnemy(s,'warrior',at.x,at.y))throw Error('door actor footprint');
   s.tick=DOOR_PRESSURE.warnAt;s.doorPressure[d.id]=DOOR_PRESSURE.warnAt;detail={...detail,id:d.id,progress:s.doorPressure[d.id],threshold:DOOR_PRESSURE.ticks};
  }else if(kind==='chest'){
   s=make('weapon_m41a',args.endless?'mission_survival_endless':args.mission??'mission_extract');
   if(args.endless){const meta=await import(new URL('./meta.mjs',location.href)),profile=meta.loadProfile(localStorage).profile;if(!profile.unlocks.includes('mode:endless'))profile.unlocks.push('mode:endless');if(!meta.saveProfile(localStorage,profile))throw Error('fresh Endless entitlement fixture');}
   for(const id of ['weapon_m56','weapon_m240','weapon_pistol','weapon_grenades','weapon_flare'])if(!core.equipWeapon(s,id))throw Error('chest fixture slots');
   s.p.rank=8;for(const w of s.supportWeapons)w.rank=8;
   const passives=[s.weaponId,...s.supportWeapons.map(w=>w.weaponId)].map(id=>core.WEAPON_DEFS[id].passive);
   for(const id of passives)for(let rank=0;rank<(args.complete?5:3);rank++)if(!core.raisePassive(s,id))throw Error('chest fixture passive');
   if(args.complete){s.evolved=true;for(const w of s.supportWeapons)w.evolved=true;}
   s.chests.push({x:s.p.x+44,y:s.p.y,kind:args.complete?'boss':'elite'});
   if(!core.evolve(s)||!s.pendingChest)throw Error('chest choice fixture did not open');
   if(args.page)core.nextChestPage(s);
   detail={...detail,type:s.pendingChest.type,page:s.pendingChest.page,offers:[...s.offers]};
  }else throw Error('Unknown fixture '+kind);
  s.paused=kind!=='chest';const raw=save.serializeRun(s);save.restoreRun(raw);
  localStorage.setItem(save.SAVE_KEY,raw);return {...detail,mission:s.missionId};
 },{kind,args});
 await go(page,'?contrat='+fixture.mission+'&reprendre=1');
 if(kind==='chest')await page.locator('.rank-panel').waitFor({state:'visible'});
 else await page.locator('#resume').waitFor({state:'visible'});
 return fixture;
}

async function checkHunt(page,width,height){
 await go(page);const option=page.locator('#mission option[value="'+HUNT+'"]');
 assert.equal(await option.count(),1);assert.ok(await option.isDisabled());
 assert.ok(await page.locator('#hunt-lock-message').isVisible());
 await go(page,'?contrat='+HUNT);assert.notEqual(await page.inputValue('#mission'),HUNT);
 assert.ok(await page.locator('#field-console').evaluate(el=>el.open));
 await page.evaluate(async()=>{
  const core=await import(new URL('./core.mjs',location.href)),meta=await import(new URL('./meta.mjs',location.href));
  const profile=meta.newProfile(),q=core.create(13131,'weapon_m41a','mission_queen_lv426');
  q.state='won';q.bossDefeated=true;meta.settleRun(profile,q);
  if(!meta.saveProfile(localStorage,profile))throw Error('fresh Hunt profile fixture rejected');
 });
 await go(page);assert.equal(await option.isDisabled(),false);
 await page.selectOption('#mission',HUNT);await page.locator('#restart').click();
 await page.waitForFunction(()=>document.querySelector('#contract-name').textContent.includes('Chasse'));
 const saved=await savePaused(page);assert.equal(saved.run.missionId,HUNT);
 await page.locator('#load').click();await page.waitForFunction(()=>document.querySelector('#contract-name').textContent.includes('Chasse'));
 const escape=await install(page,'huntEscape');
 await page.waitForFunction(()=>document.querySelector('#nest-timer').textContent.includes('05:00'));
 await page.screenshot({path:`/tmp/gameplay-v131-hunt-${width}x${height}.png`});
 const restored=await savePaused(page);assert.equal(restored.run.queen.deadline,escape.deadline);assert.equal(restored.run.tick,escape.tick);
 return {freshLocked:true,directUrlLocked:true,unlock:'synthetic prior Queen victory',deployment:true,saveAndResume:true,pausedEscapeClock:'05:00',escapeFixture:'public Queen transitions with explicitly advanced defense and rupture ticks'};
}
async function checkChests(page,width,height){
 const fixture=await install(page,'chest');assert.equal(await page.locator('#choices button').count(),3);
 await page.screenshot({path:`/tmp/gameplay-v131-chest-${width}x${height}.png`});
 const box=await page.locator('.rank-panel').boundingBox();assert.ok(box&&box.x>=0&&box.y>=0&&box.x+box.width<=width+1&&box.y+box.height<=height+1,'chest panel outside viewport: '+JSON.stringify(box));
 assert.ok(await page.locator('.rank-panel').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'horizontal chest-panel overflow');
 for(const name of ['Autres évolutions','Fermer le coffre']){
  const control=page.getByRole('button',{name,exact:true}),bounds=await control.boundingBox();
  assert.ok(bounds&&bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=width+1&&bounds.y+bounds.height<=height+1,name+' outside viewport');
 }
 assert.ok(await page.locator('#choices button small').evaluateAll(nodes=>nodes.every(n=>!/Passif.*Rang 0/.test(n.textContent)&&!/Emplacement 7\/6/.test(n.textContent))),'evolution cards must describe an evolution, not a nonexistent passive slot');
 const first=await page.locator('#choices button').evaluateAll(nodes=>nodes.map(n=>n.dataset.offer));
 assert.ok(first.every(id=>id?.startsWith('evolve:')));await page.locator('#choices button').first().focus();
 await page.keyboard.press('Shift+Tab');assert.ok(await page.locator('#chest-cancel').evaluate(el=>el===document.activeElement));
 await page.keyboard.press('Shift+Tab');assert.ok(await page.locator('#chest-next').evaluate(el=>el===document.activeElement));
 await page.keyboard.press('Enter');
 await page.waitForFunction(ids=>Array.from(document.querySelectorAll('#choices button'),n=>n.dataset.offer).some(id=>!ids.includes(id)),first);
 const second=await page.locator('#choices button').evaluateAll(nodes=>nodes.map(n=>n.dataset.offer));
 assert.equal(new Set([...first,...second]).size,6);
 await page.keyboard.press('Shift+Tab');assert.ok(await page.locator('#chest-cancel').evaluate(el=>el===document.activeElement));
 await page.keyboard.press('Enter');await page.locator('.rank-panel').waitFor({state:'hidden'});
 const cancelled=await savePaused(page);assert.equal(cancelled.run.pendingChest,null);assert.equal(cancelled.run.chests.length,1);
 await install(page,'chest',{page:1,mission:'mission_salvage'});
 assert.deepEqual(await page.locator('#choices button').evaluateAll(nodes=>nodes.map(n=>n.dataset.offer)),second);
 await page.locator('#choices button').first().click();await page.locator('.rank-panel').waitFor({state:'hidden'});
 const chosen=await savePaused(page);assert.equal(Number(chosen.run.evolved)+chosen.run.supportWeapons.filter(w=>w.evolved).length,1);
 assert.equal(chosen.run.pendingChest,null);assert.equal(chosen.run.chests.length,0);
 await install(page,'chest',{complete:true});
 assert.equal(await page.locator('#choices button[data-offer="reward:credits"]').count(),1);
 await page.locator('#choices button[data-offer="reward:credits"]').click();
 const rewarded=await savePaused(page);assert.ok(rewarded.run.chestRewards.credits>0);
 await install(page,'chest',{complete:true,endless:true});
 assert.equal(await page.locator('#choices button[data-offer="reward:credits"]').count(),0);
 await page.locator('#choices button[data-offer="reward:score"]').click();
 const scoreOnly=await savePaused(page);assert.equal(scoreOnly.run.chestRewards.credits,0);assert.ok(scoreOnly.run.chestRewards.score>0);
 await install(page,'bossGround');await resume(page);await page.waitForFunction(()=>window.__qaBossLabels>0);
 await page.screenshot({path:`/tmp/gameplay-v131-boss-${width}x${height}.png`});
 await savePaused(page);
 return {sixEvolutionChoices:true,pages:2,keyboardPaginationAndCancel:true,controlsInsideViewport:true,evolutionCopy:true,cancelPreservesChest:true,page2ResumedFromFixture:true,contracts:['mission_extract','mission_salvage'],oneEvolutionConsumed:true,bossCompleteReward:'credits',endlessCompleteReward:'score-only',bossBadgeDrawn:true,fixtureType:fixture.type};
}
async function checkGrip(page,width,height){
 const fixture=await install(page,'grip');await resume(page);
 await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Facehugger'));
 await page.keyboard.down('ArrowRight');await page.waitForTimeout(100);await page.keyboard.up('ArrowRight');
 await page.screenshot({path:`/tmp/gameplay-v131-grip-${width}x${height}.png`});
 await statusClearOfControls(page);
 const held=await savePaused(page);assert.equal(held.run.p.x,fixture.x);assert.equal(held.run.p.y,fixture.y);
 assert.ok(held.run.enemies.some(e=>e.motion?.phase==='attached'));
 await go(page,'?contrat=mission_extract&reprendre=1');await resume(page);await page.keyboard.press('Space');
 const released=await savePaused(page);assert.ok(!released.run.enemies.some(e=>e.motion?.phase==='attached'));
 assert.equal(released.run.hero.uses,1);
 const passiveRevival=await page.evaluate(async()=>{
  const core=await import(new URL('./core.mjs',location.href)),grab=await import(new URL('./hugger-grab.mjs',location.href));
  const s=core.create(13131,'weapon_motion_tracker','mission_extract','marine');s.enemies=[];s.nextSpawn=1e9;
  for(let n=0;n<5;n++)if(!core.raisePassive(s,'passive_second_wind'))throw Error('passive revival fixture rank');
  grab.attachHugger(s,core.addEnemy(s,'hugger',s.p.x+30,s.p.y));s.p.hp=1;
  s.enemyShots.push({x:s.p.x,y:s.p.y,vx:0,vy:0,life:1,damage:2,kind:'kinetic'});core.step(s);
  return s.p.hp>0&&s.state==='run'&&grab.attachedHugger(s)===null;
 });
 assert.ok(passiveRevival,'run passive revival must also release attachment');
 return {immobilized:true,noticeClearOfTouchControls:true,saveAndResume:true,abilityReleased:true,passiveRevivalReleased:true};
}
async function checkSensing(page,width,height){
 const off=await install(page,'sensor',{equipped:false});assert.equal(off.available,false);assert.equal(off.contacts.length,0);
 await page.waitForFunction(()=>document.querySelector('#motion-display').getAttribute('aria-label').includes('Aucun détecteur'));
 const normal=await install(page,'sensor');assert.equal(normal.range,500);assert.equal(normal.contacts.length,2);
 assert.ok(normal.contacts.every(e=>e.forward>=0));
 const dark=await install(page,'sensor',{dark:true});assert.equal(dark.darkRange,350);assert.equal(dark.contacts.length,1);
 const lit=await install(page,'sensor',{dark:true,flare:true});assert.equal(lit.contacts.length,2);
 await page.waitForFunction(()=>/180/.test(document.querySelector('#motion-display').getAttribute('aria-label')));
 await resume(page);
 await page.screenshot({path:`/tmp/gameplay-v131-light-${width}x${height}.png`});
 const saved=await savePaused(page);assert.ok(saved.run.rules.directives.includes('panne'));
 return {withoutTracker:0,forwardMobileContacts:2,darkRange:350,darkContacts:1,flareRestoresContact:true,save:true};
}
async function checkExtraction(page,width,height){
 await install(page,'hold');await resume(page);await page.keyboard.press('e');
 await page.waitForFunction(()=>/Extraction.*[0-9]+ s/.test(document.querySelector('#status').textContent));
 assert.match(await page.locator('#interact').textContent(),/Extraction.*s/);
 await page.screenshot({path:`/tmp/gameplay-v131-extraction-${width}x${height}.png`});await statusClearOfControls(page);await page.waitForTimeout(100);
 const start=await savePaused(page);assert.ok(start.run.extractionHold>=0&&start.run.extractionHold<1800);
 await page.waitForTimeout(200);const again=await savePaused(page);assert.equal(again.run.extractionHold,start.run.extractionHold);assert.equal(again.run.tick,start.run.tick);
 await resume(page);await page.keyboard.down('ArrowLeft');await page.waitForTimeout(500);await page.keyboard.up('ArrowLeft');
 const left=await savePaused(page);assert.equal(left.run.extractionHold,-1);
 await install(page,'hold',{progress:1798,grip:true});await page.locator('#resume').click();
 await page.waitForFunction(()=>document.querySelector('#console-title').textContent.includes('Extraction réussie'));
 const terminalGrip=await page.evaluate(async()=>{
  const core=await import(new URL('./core.mjs',location.href)),grab=await import(new URL('./hugger-grab.mjs',location.href)),save=await import(new URL('./save.mjs',location.href));
  const s=core.create(13131,'weapon_motion_tracker','mission_extract','marine');s.enemies=[];s.nextSpawn=1e9;s.tick=360*60;
  s.bossSpawned=true;s.bossDefeated=true;s.terminal.activated=true;Object.assign(s.p,s.exit);s.extractionHold=1799;
  grab.attachHugger(s,core.addEnemy(s,'hugger',s.p.x+30,s.p.y));core.step(s);
  save.restoreRun(save.serializeRun(s));return s.state==='won'&&grab.attachedHugger(s)===null;
 });assert.ok(terminalGrip,'completed hold must leave a saveable terminal state');
 return {notInstant:true,countdownDisplayed:true,noticeClearOfTouchControls:true,pauseFrozen:true,leavingResets:true,terminalGripCleanup:true,completion:'real two ticks after explicit saved 1798/1800 fixture'};
}
async function checkDoor(page,width,height){
 const fixture=await install(page,'door');await resume(page);await page.waitForTimeout(100);
 await page.screenshot({path:`/tmp/gameplay-v131-door-${width}x${height}.png`});
 const pressure=await savePaused(page);assert.equal(pressure.run.doors[fixture.id],false);assert.ok(pressure.run.doorPressure[fixture.id]>fixture.progress);
 await page.locator('#load').click();await resume(page);await page.waitForTimeout(1200);
 const opened=await savePaused(page);assert.equal(opened.run.doors[fixture.id],true);assert.equal(opened.run.doorPressure[fixture.id],0);
 return {midPressureSave:true,resumedAndForced:true,fixture:'initial 180/240 ticks positioned beside existing bulkhead'};
}
async function checkChestGamepad(page){
 await page.addInitScript(()=>{
  window.__qaPad={connected:true,mapping:'standard',index:0,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0,touched:false}))};
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[window.__qaPad]});
 });
 const press=async index=>{
  await page.evaluate(index=>{window.__qaPad.buttons[index]={pressed:true,value:1,touched:true};},index);await page.waitForTimeout(100);
  await page.evaluate(index=>{window.__qaPad.buttons[index]={pressed:false,value:0,touched:false};},index);await page.waitForTimeout(100);
 };
 await install(page,'chest');await page.waitForTimeout(100);
 const first=await page.locator('#choices button').evaluateAll(nodes=>nodes.map(n=>n.dataset.offer));
 await press(2);await page.waitForFunction(ids=>Array.from(document.querySelectorAll('#choices button'),n=>n.dataset.offer).some(id=>!ids.includes(id)),first);
 await press(1);await page.locator('.rank-panel').waitFor({state:'hidden'});
 const cancelled=await savePaused(page);assert.equal(cancelled.run.pendingChest,null);assert.equal(cancelled.run.chests.length,1);
 await install(page,'chest');await page.waitForTimeout(100);await press(0);await page.locator('.rank-panel').waitFor({state:'hidden'});
 const chosen=await savePaused(page);assert.equal(Number(chosen.run.evolved)+chosen.run.supportWeapons.filter(w=>w.evolved).length,1);assert.equal(chosen.run.chests.length,0);
 return {source:'navigator.getGamepads synthetic standard mapping sampled by the real view loop',reloadButton:2,doorButton:1,confirmButton:0,pagination:true,cancelPreservesChest:true,selectionConsumesOneChest:true};
}
async function checkEvolutionRender(page,width,height){
 await page.addInitScript(()=>{
  window.__qaEvolutionPaint={fireCurves:0,fragmentStrokes:0,flareImages:0};
  const proto=CanvasRenderingContext2D.prototype,curve=proto.quadraticCurveTo,stroke=proto.stroke,draw=proto.drawImage;
  proto.quadraticCurveTo=function(...args){window.__qaEvolutionPaint.fireCurves++;return curve.apply(this,args);};
  proto.stroke=function(...args){if(this.strokeStyle==='#ffcf80')window.__qaEvolutionPaint.fragmentStrokes++;return stroke.apply(this,args);};
  proto.drawImage=function(source,...args){if(source?.src?.includes('/outpost_ordnance/flare.png'))window.__qaEvolutionPaint.flareImages++;return draw.call(this,source,...args);};
 });
 await install(page,'evolutions');await resume(page);await page.waitForTimeout(1400);
 await page.screenshot({path:`/tmp/gameplay-v131-evolutions-${width}x${height}.png`});
 const paint=await page.evaluate(()=>window.__qaEvolutionPaint),saved=await savePaused(page),run=saved.run;
 assert.ok(paint.fireCurves>0&&paint.fragmentStrokes>0&&paint.flareImages>0,'real Canvas must paint fire, fragments and orbital flares');
 assert.ok(run.zones.some(z=>z.kind==='fire')&&run.zones.some(z=>z.kind==='flare_orbit'));
 assert.ok(run.evolved&&run.supportWeapons.every(w=>w.evolved));
 return {paint,weapons:[run.weaponId,...run.supportWeapons.map(w=>w.weaponId)],activeZones:[...new Set(run.zones.map(z=>z.kind))],tick:run.tick,fixture:'five rank 8 evolved weapons, five rank 3 affinities, three stationary 5000 HP targets; no health injection during live view',capture:`/tmp/gameplay-v131-evolutions-${width}x${height}.png`};
}

module.exports={go,observe,checkGrip,checkExtraction,checkChestGamepad,checkEvolutionRender};
if(require.main===module)(async()=>{
 const browser=await chromium.launch({executablePath:process.argv[3]||undefined,headless:true});report.browser=browser.version();
 try{
  for(const [width,height] of [[1440,900],[390,844],[844,390]]){
   const context=await browser.newContext({viewport:{width,height},hasTouch:width<900,reducedMotion:'reduce'}),page=await context.newPage(),errors=observe(page),row={viewport:[width,height],hasTouch:width<900,errors};
   row.captures=['hunt','chest','boss','grip','light','extraction','door'].map(kind=>`/tmp/gameplay-v131-${kind}-${width}x${height}.png`);
   if(height>500)row.captures.push(`/tmp/gameplay-v131-evolutions-${width}x${height}.png`);
   report.results.push(row);
   await context.addInitScript(()=>{
    window.__qaBossLabels=0;const paint=CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText=function(text,...args){if(text==='BOSS')window.__qaBossLabels++;return paint.call(this,text,...args);};
   });
   try{
    for(const [name,check] of Object.entries({hunt:checkHunt,chests:checkChests,grip:checkGrip,sensing:checkSensing,extraction:checkExtraction,door:checkDoor})){
     try{row[name]=await check(page,width,height);}catch(error){row.failures??=[];row.failures.push({check:name,error:error.stack});}
    }
    if(width===1440){try{row.gamepad=await checkChestGamepad(page);}catch(error){row.failures??=[];row.failures.push({check:'gamepad',error:error.stack});}}
    if(height>500){try{row.evolutions=await checkEvolutionRender(page,width,height);}catch(error){row.failures??=[];row.failures.push({check:'evolutions',error:error.stack});}}
    if(!await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)){row.failures??=[];row.failures.push({check:'layout',error:'document horizontal overflow'});}
   }finally{await context.close();}
  }
 }finally{await browser.close();}
 assert.ok(report.results.every(row=>!row.failures?.length&&!row.errors.length),'browser acceptance failures recorded below');
 report.status='PASS';
 console.log(JSON.stringify(report,null,2));
})().catch(error=>{report.status='FAIL';report.failure=error.stack;console.log(JSON.stringify(report,null,2));process.exitCode=1;});
