// v1.33 acceptance: node scripts/test_gameplay_v133.cjs [origin] [chromium]
// Fresh synthetic profiles and positioned save fixtures. Never a human 15-minute
// Survival, a natural 60-second defense, an artistic 1:1 approval or an FPS test.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const origin=process.argv[2]||'http://127.0.0.1:8765';
const report={version:'1.33',date:new Date().toISOString(),results:[],scope:'Prototype core UI, progression, compatibility and achievements in fresh local contexts',limits:[
 'Operations crosses a saved 53999-tick boundary; sas defense crosses a saved 3598/3600-tick boundary.',
 'Chapter wins are declared terminal facts passed to the public settlement API, not played Survival victories.',
 'Burn fixture performs 29 real core cone kills before saving, followed by the thirtieth kill in the live view.',
 'Navigation owns accueil/world/offline acceptance. No FPS, physical-controller, balance or artistic 1:1 claim.'
]};
function observe(page){const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))errors.push(r.status()+' '+r.url());});page.on('requestfailed',r=>{if(!r.url().endsWith('favicon.ico'))errors.push(r.url()+' '+r.failure()?.errorText);});return errors;}
async function go(page,query=''){await page.goto(origin+'/prototype/index.html'+query);await page.waitForLoadState('networkidle');}
async function profile(page){return page.evaluate(async()=>{const meta=await import(new URL('./meta.mjs',location.href));return meta.loadProfile(localStorage).profile;});}
async function rawSave(page){return page.evaluate(async()=>{const {SAVE_KEY}=await import(new URL('./save.mjs',location.href));return localStorage.getItem(SAVE_KEY);});}
async function saved(page){return JSON.parse(await rawSave(page));}
async function savePaused(page){
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>{if(!document.querySelector('#field-console').open)document.querySelector('#pause').click();requestAnimationFrame(resolve);})));
 await page.locator('#save').waitFor({state:'visible'});await page.locator('#save').click();return saved(page);
}
async function resume(page){await page.locator('#resume').click();await page.waitForFunction(()=>!document.querySelector('#field-console').open);}
async function playBriefly(page){
 await page.bringToFront();await page.evaluate(()=>new Promise(resolve=>{
  document.querySelector('#resume').click();let frames=3;
  const stop=()=>{if(--frames){requestAnimationFrame(stop);return;}document.querySelector('#pause').click();resolve();};requestAnimationFrame(stop);
 }));await page.locator('#save').waitFor({state:'visible'});
}
async function image(page,name,w,h){const path=`/tmp/gameplay-v133-${name}-${w}x${h}.png`;await page.screenshot({path});return path;}
async function inside(page,selector,w,h){const box=await page.locator(selector).boundingBox();assert.ok(box&&box.x>=0&&box.y>=0&&box.x+box.width<=w+1&&box.y+box.height<=h+1,selector+' outside viewport: '+JSON.stringify(box));assert.ok(await page.locator(selector).evaluate(el=>el.scrollWidth<=el.clientWidth+1),selector+' horizontal overflow');}
async function resetProfile(page,legacy=false){return page.evaluate(async legacy=>{
 const meta=await import(new URL('./meta.mjs',location.href));const p=meta.newProfile();
 if(legacy){delete p.progression;p.version=3;p.unlocks.push('crew:rain_carradine','crew:bishop','weapon:weapon_m240','directive:flamme');p.credits=400;p.ranks.physique=1;p.earned=p.credits+meta.totalSpent(p);p.runs=8;p.bestScore=987;p.lastRun='synthetic old signature';p.dossiers=['place:hadley:assembly'];p.choices={directives:['flamme'],alert:3,difficulty:'veteran'};localStorage.setItem(meta.PROFILE_KEY,JSON.stringify(p));localStorage.removeItem(meta.PROFILE_BACKUP_KEY);}
 else if(!meta.saveProfile(localStorage,p))throw Error('fresh profile fixture');
 return p;
 },legacy);}
async function put(page,kind,args={}){
 return page.evaluate(async({kind,args})=>{
  const core=await import(new URL('./core.mjs',location.href)),save=await import(new URL('./save.mjs',location.href)),meta=await import(new URL('./meta.mjs',location.href)),{starterWeapon}=await import(new URL('./survival.mjs',location.href));
  if(args.reset!==false&&!meta.saveProfile(localStorage,meta.newProfile()))throw Error('profile reset');
  const mission=args.mission||'mission_extract',weapon=args.weapon||starterWeapon(mission),s=core.create(13333,weapon,mission,args.crew||undefined,{rules:{directives:[],alert:kind==='alert'?2:0,daily:''}});s.nextSpawn=1e9;s.enemies=[];
  let info={kind,mission:s.missionId};
  if(kind==='ops'){s.tick=15*60*60-1;info.boundary=s.tick;}
  else if(kind==='alert'){
   s.p.level=8;s.p.xp=7;for(let n=0;n<3;n++)if(!core.raisePassive(s,'passive_mentorship'))throw Error('mentor fixture');
   Object.assign(s.p,{x:s.terminal.x,y:s.terminal.y});info={...info,threshold:core.xpNeeded(s),xp:s.p.xp,initial:2,caches:s.cacheTerminals.map(c=>({id:c.id,x:c.x,y:c.y}))};
  }else if(kind==='sas'){
   const d=core.sceneOf(s).doors[0],c=core.doorCenter(d);Object.assign(s.p,{x:c.x-48,y:c.y,invuln:1000000,reload:9999});s.tick=3598;
   const e=core.addEnemy(s,'spitter',c.x+120,c.y);if(!e)throw Error('sas threat footprint');
   s.sasDefense={doorId:d.id,ticks:3598,bestTicks:3598};info={...info,doorId:d.id,initialTicks:3598};
  }else if(kind==='burns'){
   s.p.rank=8;for(let n=0;n<29;n++)if(!core.addEnemy(s,'egg',s.p.x+80,s.p.y))throw Error('egg fixture');
   core.step(s);if(s.stats.burnedEggs!==29)throw Error('29 real incendiary cone kills');
   if(!core.addEnemy(s,'egg',s.p.x+80,s.p.y))throw Error('thirtieth egg');s.p.cooldown=0;info={...info,before:29};
  }else if(kind!=='plain')throw Error('Unknown fixture '+kind);
  s.paused=true;let raw=save.serializeRun(s);
  if(args.legacy){const d=JSON.parse(raw);delete d.run.accessVersion;delete d.run.alertState;delete d.run.sasDefense;if(d.run.stats)delete d.run.stats.burnedEggs;raw=JSON.stringify(d);}
  const restored=save.restoreRun(raw);localStorage.setItem(save.SAVE_KEY,raw);return {...info,accessVersion:restored.accessVersion};
 },{kind,args});
}
async function load(page,kind,args={}){const fixture=await put(page,kind,args);await go(page,'?contrat='+fixture.mission+'&reprendre=1');await page.locator('#resume').waitFor({state:'visible'});return fixture;}
async function alterSave(page,mode,point=null){return page.evaluate(async({mode,point})=>{
 const save=await import(new URL('./save.mjs',location.href)),s=save.restoreRun(localStorage.getItem(save.SAVE_KEY));
 if(mode==='point'){Object.assign(s.p,point);s.nextSpawn=1e9;}
 else if(mode==='death'){s.p.hp=1;s.p.invuln=0;s.enemyShots.push({x:s.p.x,y:s.p.y,vx:0,vy:0,life:2,damage:2,kind:'kinetic'});}
 else throw Error('Unknown save alteration');
 s.paused=true;const raw=save.serializeRun(s);save.restoreRun(raw);localStorage.setItem(save.SAVE_KEY,raw);return s.missionId;
 },{mode,point});}
async function unlockProofs(page,steps){return page.evaluate(async steps=>{
 const core=await import(new URL('./core.mjs',location.href)),meta=await import(new URL('./meta.mjs',location.href)),{starterWeapon}=await import(new URL('./survival.mjs',location.href));const p=meta.loadProfile(localStorage).profile;
 const results=[];for(const {mission,difficulty='colonial'}of steps){const s=core.create(133,starterWeapon(mission),mission,undefined,{difficulty});s.tick=(mission==='mission_survival_apc'?2100:1500)*60;s.state='won';results.push(meta.settleRun(p,s));}
 if(!meta.saveProfile(localStorage,p))throw Error('synthetic settlement profile');return {profile:p,results};
 },steps);}
async function enabled(page,mission){return !(await page.locator(`#mission option[value="${mission}"]`).isDisabled());}
async function bootAndLocks(page,w,h){
 await go(page);await resetProfile(page);await go(page);await inside(page,'#field-console',w,h);const p=await profile(page);assert.equal(p.version,4);assert.deepEqual(p.progression.wins,[]);
 for(const mission of ['mission_queen_operation','mission_betty_route','mission_salvage','mission_survival_f79','mission_survival_f24'])assert.equal(await enabled(page,mission),false,mission);
 await put(page,'plain');const before=await rawSave(page);await go(page,'?contrat=mission_queen_operation');await page.locator('#access-lock-message').waitFor({state:'visible'});assert.ok(await page.locator('#field-console').evaluate(el=>el.open));assert.equal(await rawSave(page),before);
 const capture=await image(page,'locked',w,h);await page.selectOption('#mission','mission_extract');assert.ok(await page.locator('#loadout option[value="weapon_f44aa"]').isDisabled());
 return {profileVersion:4,newGatesLocked:true,directUrlPreflight:true,savedRunPreserved:true,f44ExtractContinuityGuard:true,capture};
}
async function legacyResume(page,w,h){
 const fixture=await load(page,'plain',{mission:'mission_salvage',weapon:'weapon_f44aa',crew:'rain_carradine',legacy:true});assert.equal(fixture.accessVersion,132);await playBriefly(page);const run=(await savePaused(page)).run;assert.equal(run.missionId,'mission_salvage');assert.equal(run.crewId,'rain_carradine');assert.equal(run.weaponId,'weapon_f44aa');assert.equal(run.accessVersion,132);
 assert.deepEqual((await profile(page)).progression.grants,[]);assert.equal(await enabled(page,'mission_salvage'),false);
 await resume(page);const capture=await image(page,'legacy-rain',w,h);await savePaused(page);
 for(const mission of ['mission_hunt_lv426','mission_survival_endless']){await put(page,'plain',{mission,legacy:true});const before=await rawSave(page);await go(page,'?contrat='+mission+'&reprendre=1');await page.locator('#access-lock-message').waitFor({state:'visible'});assert.ok(await page.locator('#field-console').evaluate(el=>el.open));assert.equal(await rawSave(page),before);}
 await put(page,'plain',{mission:'mission_salvage'});const modern=await rawSave(page);await go(page,'?contrat=mission_salvage&reprendre=1');await page.locator('#access-lock-message').waitFor({state:'visible'});assert.equal(await rawSave(page),modern);
 return {legacyExactRainKitResumed:true,noNewGrants:true,newArchiveStillLocked:true,huntAndEndlessStillLocked:true,modernLockedSavePreserved:true,capture};
}
async function migration(page,w,h){
 const old=await resetProfile(page,true);await go(page);const migrated=await profile(page);assert.equal(migrated.version,4);
 for(const key of ['credits','earned','ranks','unlocks','choices','dossiers','lastRun','runs','bestScore'])assert.deepEqual(migrated[key],old[key],key);
 assert.ok(migrated.progression.grants.length);for(const key of ['wins','colonialWins','survived15'])assert.deepEqual(migrated.progression[key],[]);
 assert.equal(await enabled(page,'mission_salvage'),true);assert.equal(await enabled(page,'mission_survival_f24'),true);
 await page.evaluate(async()=>{const meta=await import(new URL('./meta.mjs',location.href));if(!meta.saveProfile(localStorage,meta.loadProfile(localStorage).profile))throw Error('persist migration');});
 await page.selectOption('#mission','mission_extract');await page.locator('#restart').click();await savePaused(page);await page.locator('[data-screen="controls"]:visible').click();await page.locator('#meta-panel summary').click();
 const chapter=page.locator('#meta-body [data-chapter="F24"]');assert.equal(await chapter.getAttribute('data-legacy'),'true');assert.match(await chapter.textContent(),/Accès conservé.*victoire non enregistrée/);await chapter.scrollIntoViewIfNeeded();const capture=await image(page,'migration',w,h);await inside(page,'#field-console',w,h);
 const table=page.getByRole('region',{name:'Tableau des réquisitions permanentes',exact:true});assert.equal(await table.getAttribute('tabindex'),'0');await table.scrollIntoViewIfNeeded();
 const size=await table.evaluate(el=>({clientWidth:el.clientWidth,scrollWidth:el.scrollWidth}));
 if(size.scrollWidth>size.clientWidth){await table.focus();await page.keyboard.press('ArrowRight');await page.waitForFunction(()=>document.querySelector('.meta-table-scroll').scrollLeft>0);}
 const tableCapture=await image(page,'migration-table',w,h);await inside(page,'#field-console',w,h);
 return {v3FieldsPreserved:true,v4Persisted:true,grantsPreservedWithoutWins:true,legacyLabels:true,tableRegion:{...size,focusable:true,keyboardScrollable:size.scrollWidth>size.clientWidth},capture,tableCapture};
}
async function operationsBoundary(page,w,h){
 const fixture=await load(page,'ops',{mission:'mission_survival'});assert.equal(await enabled(page,'mission_queen_operation'),false);await playBriefly(page);const run=(await savePaused(page)).run,p=await profile(page);assert.ok(run.tick>=54000);assert.deepEqual(p.progression.survived15,['F86']);assert.deepEqual(p.progression.wins,[]);assert.equal(await enabled(page,'mission_queen_operation'),true);assert.equal(await enabled(page,'mission_betty_route'),false);
 return {savedStartTick:fixture.boundary,observedTick:run.tick,operationsOpened:true,bettyChapterStillRequired:true,noInventedWin:true,capture:await image(page,'operations',w,h)};
}
async function chapters(page,w,h){
 await resetProfile(page);await unlockProofs(page,[{mission:'mission_survival',difficulty:'recruit'},{mission:'mission_survival_apc',difficulty:'recruit'}]);await go(page);assert.equal(await enabled(page,'mission_salvage'),false);assert.equal(await enabled(page,'mission_survival_f79'),false);assert.deepEqual((await profile(page)).progression.wins,['F86']);
 await unlockProofs(page,[{mission:'mission_survival'}]);await go(page);assert.equal(await enabled(page,'mission_survival_f79'),true);
 await unlockProofs(page,[{mission:'mission_survival_f79',difficulty:'recruit'}]);await go(page);assert.equal(await enabled(page,'mission_salvage'),true);assert.equal(await enabled(page,'mission_survival_f92'),false);
 await page.selectOption('#mission','mission_salvage');assert.ok(await page.locator('#loadout option[value="weapon_f44aa"]').isDisabled());
 // A stale selected kit (e.g. a profile change) must retain the launch guard too.
 await page.locator('#loadout').evaluate(el=>{el.value='weapon_f44aa';el.dispatchEvent(new Event('change'));});assert.ok(await page.locator('#restart').isDisabled());assert.match(await page.locator('#access-lock-message').textContent(),/Romulus|Rain/);
 await unlockProofs(page,[{mission:'mission_survival_f79'},{mission:'mission_survival_f92'},{mission:'mission_survival_f97'},{mission:'mission_survival_p12'},{mission:'mission_survival_c17'}]);await go(page);assert.equal(await enabled(page,'mission_survival_f24'),true);const p=await profile(page);assert.equal(p.unlocks.filter(id=>id==='crew:rain_carradine').length,1);assert.ok(!p.progression.wins.includes('F24'));
 await page.selectOption('#mission','mission_salvage');await page.selectOption('#loadout','weapon_f44aa');assert.equal(await page.locator('#restart').isDisabled(),false);await page.locator('#restart').click();const run=(await savePaused(page)).run;assert.equal(run.crewId,'rain_carradine');assert.equal(run.accessVersion,133);await resume(page);const capture=await image(page,'chapters-rain',w,h);await savePaused(page);
 return {method:'synthetic terminal facts via public settleRun, UI gates checked after each profile update',hadleyPlusApcOneChapter:true,recruitCannotAdvanceChapter:true,archivesAfterTwoChapters:true,lockedRainOption:true,staleF44SelectionBlocksLaunch:true,colonialChainToC17:true,f24AccessibleButNotWon:true,rainUnlockedOnce:true,newRainDeployment:true,capture};
}
async function profileStorage(page,w,h,context){
 await resetProfile(page,true);await load(page,'plain',{mission:'mission_salvage',reset:false});const before=(await savePaused(page)).run;
 const other=await context.newPage(),otherErrors=observe(other);try{
  await go(other);await resetProfile(other);await page.waitForFunction(()=>document.querySelector('#mission option[value="mission_salvage"]').disabled);const after=(await savePaused(page)).run;assert.deepEqual(after,before);
  await playBriefly(page);assert.match(await page.locator('#save-status').textContent(),/chapitres|Survie/);const denied=(await savePaused(page)).run;assert.deepEqual(denied,before);
  await load(page,'plain',{mission:'mission_salvage',legacy:true,reset:false});const legacy=(await savePaused(page)).run;await playBriefly(page);const resumed=(await savePaused(page)).run;assert.equal(resumed.missionId,'mission_salvage');assert.equal(resumed.accessVersion,132);assert.ok(resumed.tick>legacy.tick);assert.deepEqual((await profile(page)).progression.grants,[]);assert.deepEqual((await profile(page)).progression.wins,[]);assert.deepEqual(otherErrors,[]);
 }finally{await other.close();}
 return {realCrossTabStorageEvent:true,pausedRunUnchanged:true,modern133ResumeDeniedWithReason:true,modernSavePreserved:true,legacy132Resumed:true,noInventedGrantsOrWins:true,newDeploymentLocked:true,capture:await image(page,'storage',w,h)};
}
async function interactOnce(page){
 await resume(page);await page.keyboard.press('e');
 // Une image peut ne traiter aucun pas de 1/60 s. Laisser au moteur
 // le temps de consommer l’appui avant de remettre la partie en pause.
 await page.evaluate(()=>new Promise(resolve=>{
   const start=performance.now();
   function frame(now){if(now-start>=34)resolve();else requestAnimationFrame(frame);}
   requestAnimationFrame(frame);
 }));
 return savePaused(page);
}
async function alertHud(page,w,h){
 const fixture=await load(page,'alert');assert.match(await page.locator('#field-alert').textContent(),/2\/5/);assert.equal(await page.locator('#field-xp').evaluate(el=>el.max),fixture.threshold);assert.equal(await page.locator('#field-xp').evaluate(el=>el.value),fixture.xp);
 let run=(await interactOnce(page)).run;assert.equal(run.alertState.current,3);assert.equal(run.alertState.events.length,1);run=(await interactOnce(page)).run;assert.equal(run.alertState.events.length,1);
 for(const point of fixture.caches){
   const length=run.alertState.events.length+1;
   await alterSave(page,'point',{x:point.x,y:point.y});
   await go(page,'?contrat=mission_extract&reprendre=1');await page.locator('#resume').waitFor({state:'visible'});
   run=(await interactOnce(page)).run;assert.equal(run.alertState.events.length,length);
   run=(await interactOnce(page)).run;assert.equal(run.alertState.events.length,length);
 }
 assert.equal(run.alertState.current,5);assert.equal(run.rules.alert,2);assert.equal(run.alertState.events.length,4);assert.equal(new Set(run.alertState.events.map(e=>e.id)).size,4);
 await resume(page);await page.waitForFunction(()=>document.querySelector('#field-alert').textContent.includes('5/5'));await inside(page,'#field-alert',w,h);const capture=await image(page,'alert',w,h);run=(await savePaused(page)).run;const held=JSON.stringify(run.alertState);await page.locator('#load').click();await page.locator('#resume').waitFor({state:'visible'});assert.equal(JSON.stringify((await savePaused(page)).run.alertState),held);
 return {relayOnce:true,threeAuthoredCachesOnce:true,currentCappedAt5:true,initialRemains2:true,xpMeterUsesActualThreshold:fixture.threshold,mentorFixtureRank:3,saveAndResume:true,positionedCacheFixtures:true,capture};
}
async function deathSettlement(page,unlock){
 const mission=await alterSave(page,'death');await go(page,'?contrat='+mission+'&reprendre=1');await page.locator('#resume').click();await page.waitForFunction(()=>document.querySelector('#console-title').textContent==='Signal perdu');const p=await profile(page);assert.ok(p.unlocks.includes(unlock));const runs=p.runs;
 await go(page,'?contrat='+mission+'&reprendre=1');await page.locator('#resume').click();await page.waitForFunction(()=>document.querySelector('#console-title').textContent==='Signal perdu');const again=await profile(page);assert.equal(again.runs,runs);assert.equal(again.unlocks.filter(id=>id===unlock).length,1);return {runs,idempotent:true};
}
async function sas(page,w,h){
 const fixture=await load(page,'sas');assert.match(await page.locator('#field-sas').textContent(),/59\/60/);const before=(await savePaused(page)).run;await page.waitForTimeout(150);const paused=(await savePaused(page)).run;assert.equal(paused.tick,before.tick);assert.deepEqual(paused.sasDefense,before.sasDefense);
 await page.locator('#load').click();await page.locator('#resume').waitFor({state:'visible'});await playBriefly(page);let run=(await savePaused(page)).run;assert.equal(run.sasDefense.bestTicks,3600);assert.ok(!(await profile(page)).unlocks.includes('weapon:weapon_sentry'));
 await resume(page);await page.waitForFunction(()=>document.querySelector('#field-sas').textContent.includes('60/60'));await inside(page,'#field-sas',w,h);const capture=await image(page,'sas',w,h);await savePaused(page);const settled=await deathSettlement(page,'weapon:weapon_sentry');
 return {savedStart:fixture.initialTicks,realBoundaryCrossed:true,fixtureInvulnerability:1000000,pauseFrozen:true,saveAndResume:true,hudComplete:true,unlockOnlyAfterSettlement:true,settled,capture};
}
async function burns(page,w,h){
 const fixture=await load(page,'burns',{weapon:'weapon_m240'});assert.equal((await saved(page)).run.stats.burnedEggs,fixture.before);assert.ok(!(await profile(page)).unlocks.includes('weapon:weapon_m240'));await playBriefly(page);let run=(await savePaused(page)).run;assert.equal(run.stats.burnedEggs,30);assert.equal(run.stats.eggs,30);assert.ok(!(await profile(page)).unlocks.includes('weapon:weapon_m240'));
 const attribution=await page.evaluate(async()=>{
  const core=await import(new URL('./core.mjs',location.href)),success=await import(new URL('./success-stats.mjs',location.href));const s=core.create(133,'weapon_m41a','mission_extract','marine');s.nextSpawn=1e9;s.enemies=[];const e=core.addEnemy(s,'egg',s.p.x+70,s.p.y);e.hp=1;for(let n=0;n<12;n++)core.step(s);return {eggs:s.stats.eggs,burned:s.stats.burnedEggs,m240:success.isIncendiarySource('weapon_m240'),flare:success.isIncendiarySource('weapon_flare')};
 });assert.deepEqual(attribution,{eggs:1,burned:0,m240:true,flare:false});await resume(page);const capture=await image(page,'burns',w,h);await savePaused(page);const settled=await deathSettlement(page,'weapon:weapon_m240');
 return {coreConeKillsBeforeSave:29,liveViewThirtiethKill:true,sourceAttribution:attribution,unlockOnlyAfterSettlement:true,settled,capture};
}
module.exports={go,observe,bootAndLocks,legacyResume,migration,operationsBoundary,chapters,profileStorage,alertHud,sas,burns};
if(require.main===module)(async()=>{
 const browser=await chromium.launch({executablePath:process.argv[3]||undefined,headless:true});report.browser=browser.version();
 try{for(const [w,h]of [[1440,900],[390,844],[844,390]]){const context=await browser.newContext({viewport:{width:w,height:h},hasTouch:w<900,reducedMotion:'reduce'}),page=await context.newPage();page.setDefaultTimeout(10000);const row={viewport:[w,h],errors:observe(page)};report.results.push(row);
  try{for(const [name,check]of Object.entries({bootAndLocks,legacyResume,migration,operationsBoundary,chapters,profileStorage,alertHud,sas,burns})){
   try{row[name]=await check(page,w,h,context);console.error(w+'x'+h+' '+name+' PASS');}catch(error){row.failures??=[];row.failures.push({check:name,error:error.stack});console.error(w+'x'+h+' '+name+' FAIL: '+error.message);}
  }}finally{await context.close();}
 }}finally{await browser.close();}
 assert.ok(report.results.every(row=>!row.errors.length&&!row.failures?.length),'acceptance failures recorded below');report.status='PASS';console.log(JSON.stringify(report,null,2));
})().catch(error=>{report.status='FAIL';report.failure=error.stack;console.log(JSON.stringify(report,null,2));process.exitCode=1;});
