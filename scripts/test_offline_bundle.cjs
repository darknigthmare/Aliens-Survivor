// Serve the five build_standalone.py outputs in /offline, then disconnect each page.
// node scripts/test_offline_bundle.cjs http://127.0.0.1:8765 /usr/bin/chromium
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.argv[3]||undefined,headless:true});
 const origin=process.argv[2]||'http://127.0.0.1:8765',rows=[],endlessRows=[],huntRows=[],chestRows=[],protocolRows=[],gateRows=[];
 const {newProfile,PROFILE_KEY}=await import('../prototype/meta.mjs');
 const legacyProfile=newProfile();delete legacyProfile.progression;legacyProfile.version=3;
 if(!legacyProfile.unlocks.includes('crew:rain_carradine'))legacyProfile.unlocks.push('crew:rain_carradine');
 const {create}=await import('../prototype/core.mjs'),{serializeRun}=await import('../prototype/save.mjs');
 const {beginWorld,encodeWorld}=await import('../prototype/world-engine.mjs'),{hadleyHorde}=await import('../prototype/world-horde.mjs');
 const coreCurrent=serializeRun(create(133,'weapon_m41a','mission_salvage')),coreOld=JSON.parse(coreCurrent);delete coreOld.run.accessVersion;
 const worldCurrent=encodeWorld(beginWorld(hadleyHorde)),worldOld=JSON.parse(worldCurrent);delete worldOld.accessVersion;
 const viewports=[[1440,900],[390,844],[844,390]];
 const pages=[['Accueil','#title-enter'],['','#game'],['Expeditions','#screen'],['Marine','#large'],['Creatures','#specimen']];
 try{
  for(const [width,height] of viewports)for(const [name,selector] of pages){
   const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'}),page=await context.newPage(),errors=[],requests=[];
   await page.addInitScript(({key,profile})=>localStorage.setItem(key,JSON.stringify(profile)),{key:PROFILE_KEY,profile:legacyProfile});
   const url=origin+'/offline/Aliens-Survivor'+(name?'-'+name:'')+'.html';
   page.on('pageerror',e=>errors.push(e.message));
   page.on('request',r=>{if(/^https?:/.test(r.url())&&r.url().split('?')[0]!==url)requests.push(r.url());});
   const query=name==='Expeditions'?'?monde=hadley':name===''?'?contrat=mission_survival_c17':'';
   await page.goto(url+query);await page.locator(selector).waitFor({state:'attached'});
   await context.setOffline(true);await page.waitForTimeout(500);
   if(name==='Accueil'){await page.locator('#studio-skip').click();await page.locator('#title-enter').click();await page.locator('#main-screen').waitFor({state:'visible'});}
   else if(name==='Creatures'){
    for(const species of ['runner','protomorph','stompy']){await page.selectOption('#creature',species);await page.waitForFunction(()=>document.querySelector('#inspection-status').textContent.startsWith('Ancrage'));}
    assert.match(await page.locator('#gallery-return').getAttribute('href'),/Aliens-Survivor-Accueil\.html/);
   }else if(name==='Marine'){await page.selectOption('#gear','weapon_m240');await page.waitForTimeout(250);}
   else{await page.locator('#pause').click();await page.locator('#resume').waitFor({state:'visible'});await page.locator('#resume').click();}
   assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
   let migration=null;
   if(name==='Expeditions'){
    migration=await page.evaluate(async()=>{const {loadProfile}=await import('survivor/meta.mjs');const {profile}=loadProfile(localStorage);return {version:profile.version,hordePermission:profile.progression.grants.includes('world:hadley-horde'),wins:profile.progression.wins};});
    assert.deepEqual(migration,{version:4,hordePermission:true,wins:[]});
   }
   rows.push({page:name||'Game',viewport:[width,height],legacyProfileMigration:migration,errors,externalOrCompanionRequests:requests});await context.close();
  }
  const profile=newProfile();profile.unlocks.push('mode:endless','mode:hunt');profile.choices.difficulty='veteran';
  for(const [mission,label,results] of [['mission_survival_endless','Infini',endlessRows],['mission_hunt_lv426','Chasse',huntRows]])for(const [width,height] of viewports){
   const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'}),page=await context.newPage(),errors=[],requests=[];
   await page.addInitScript(({key,profile})=>localStorage.setItem(key,JSON.stringify(profile)),{key:PROFILE_KEY,profile});
   const url=origin+'/offline/Aliens-Survivor.html';
   page.on('pageerror',e=>errors.push(e.message));
   page.on('request',r=>{if(/^https?:/.test(r.url())&&r.url().split('?')[0]!==url)requests.push(r.url());});
   await page.goto(url+'?contrat='+mission);await context.setOffline(true);
   await page.waitForFunction(()=>document.querySelector('#contract-name').textContent.includes('Vétéran'));
   await page.locator('#pause').click();await page.locator('#save').click();
   const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('aliens-survivor-prototype-v1')));
   assert.equal(saved.run.missionId,mission);assert.equal(saved.run.difficulty,'veteran');assert.equal(saved.run.paused,true);
   await page.locator('#load').click();await page.waitForFunction(()=>document.querySelector('#save-status').textContent==='Partie restaurée.');
   assert.ok((await page.locator('#contract-name').textContent()).includes(label));
   const clock=await page.locator('#field-clock').textContent();await page.locator('#resume').click();
   await page.waitForFunction(previous=>document.querySelector('#field-clock').textContent!==previous,clock);
   await page.locator('#pause').click();await page.locator('#save').click();
   const resumed=await page.evaluate(async()=>{
    const {SAVE_KEY,restoreRun}=await import('survivor/save.mjs');
    const run=restoreRun(localStorage.getItem(SAVE_KEY));
    return {mission:run.missionId,difficulty:run.difficulty,tick:run.tick,queen:run.queen};
   });
   assert.equal(resumed.mission,mission);assert.equal(resumed.difficulty,'veteran');assert.ok(resumed.tick>saved.run.tick);
   if(mission==='mission_hunt_lv426'){
    assert.ok(resumed.queen,'the standalone retained the Queen-site state');
    for(const key of ['phase','phaseAt','deadline'])assert.equal(resumed.queen[key],saved.run.queen[key],'restored Queen '+key);
   }
   assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
   results.push({viewport:[width,height],mission:saved.run.missionId,difficulty:saved.run.difficulty,saveAndResume:'PASS',tickBefore:saved.run.tick,tickAfter:resumed.tick,embeddedModuleRestore:'PASS',errors,externalOrCompanionRequests:requests});
   await context.close();
  }
  for(const [width,height] of viewports){
   const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'}),page=await context.newPage(),errors=[],requests=[];
   const url=origin+'/offline/Aliens-Survivor.html';
   page.on('pageerror',e=>errors.push(e.message));
   page.on('request',r=>{if(/^https?:/.test(r.url())&&r.url().split('?')[0]!==url)requests.push(r.url());});
   await page.goto(url+'?contrat=mission_extract');await page.locator('#game').waitFor({state:'attached'});await context.setOffline(true);
   await page.locator('#pause').click();
   // Build a legitimate reserved choice using only the standalone's import map,
   // not source files from the server. Then exercise the actual offline dialog.
   const reservation=await page.evaluate(async()=>{
    const {create,equipWeapon,raisePassive,eligibleEvolutions,openSurvivalChest}=await import('survivor/core.mjs');
    const {SAVE_KEY,serializeRun,restoreRun}=await import('survivor/save.mjs');
    const run=create(131,'weapon_m41a','mission_extract');run.nextSpawn=10**9;run.p.reload=10**9;run.p.rank=8;
    if(!equipWeapon(run,'weapon_m56'))throw new Error('Offline M56 setup failed');run.supportWeapons[0].rank=8;
    for(const id of ['passive_cadence','passive_stabilizer'])for(let n=0;n<3;n++)if(!raisePassive(run,id))throw new Error('Offline affinity setup failed: '+id);
    const location={x:run.p.x,y:run.p.y,kind:'boss'};run.chests.push(location);
    if(eligibleEvolutions(run).length!==2||!openSurvivalChest(run,0)||run.pendingChest?.type!=='evolution')throw new Error('Offline chest reservation failed');
    const raw=serializeRun(run),restored=restoreRun(raw);
    if(serializeRun(restored)!==raw)throw new Error('Offline reservation round-trip differed');
    localStorage.setItem(SAVE_KEY,raw);return {raw,location,offers:run.offers};
   });
   await page.locator('#load').click();await page.locator('#chest-cancel').waitFor({state:'visible'});
   assert.equal(await page.locator('#choices button').count(),2);
   assert.match(await page.locator('#rank-title').textContent(),/Coffre de boss/);
   await page.locator('#chest-cancel').click();await page.locator('.rank-panel').waitFor({state:'hidden'});
   await page.locator('#pause').click();await page.locator('#save').click();
   const cancelled=await page.evaluate(()=>JSON.parse(localStorage.getItem('aliens-survivor-prototype-v1')).run);
   assert.equal(cancelled.pendingChest,null);assert.deepEqual(cancelled.chests,[reservation.location]);
   assert.equal(cancelled.chestRewards.credits,0);assert.equal(cancelled.chestRewards.bosses,0);assert.equal(cancelled.evolved,false);
   assert.ok(cancelled.supportWeapons.every(w=>!w.evolved));
   await page.evaluate(raw=>localStorage.setItem('aliens-survivor-prototype-v1',raw),reservation.raw);
   await page.locator('#load').click();await page.locator('#chest-cancel').waitFor({state:'visible'});
   const selected=await page.locator('#choices button').first().getAttribute('data-offer');assert.ok(reservation.offers.includes(selected));
   await page.locator('#choices button').first().click();await page.locator('.rank-panel').waitFor({state:'hidden'});
   await page.locator('#pause').click();await page.locator('#save').click();
   const chosen=await page.evaluate(async()=>{
    const {SAVE_KEY,restoreRun}=await import('survivor/save.mjs');const run=restoreRun(localStorage.getItem(SAVE_KEY));
    return {pending:run.pendingChest,chests:run.chests.length,bosses:run.chestRewards.bosses,credits:run.chestRewards.credits,evolutions:Number(run.evolved)+run.supportWeapons.filter(w=>w.evolved).length};
   });
   assert.deepEqual(chosen,{pending:null,chests:0,bosses:1,credits:50,evolutions:1});
   assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
   chestRows.push({viewport:[width,height],embeddedModuleReservation:'PASS',reservedSaveAndResume:'PASS',cancelReturnsSameChest:'PASS',choiceConsumesOnce:'PASS',selected,errors,externalOrCompanionRequests:requests});
   await context.close();
  }
  for(const [width,height] of viewports){
   const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'}),page=await context.newPage(),errors=[],requests=[];
   await page.addInitScript(({key,profile})=>localStorage.setItem(key,JSON.stringify(profile)),{key:PROFILE_KEY,profile:legacyProfile});
   const url=origin+'/offline/Aliens-Survivor.html';
   page.on('pageerror',e=>errors.push(e.message));
   page.on('request',r=>{if(/^https?:/.test(r.url())&&r.url().split('?')[0]!==url)requests.push(r.url());});
   await page.goto(url+'?contrat=mission_extract');await page.locator('#game').waitFor({state:'attached'});await context.setOffline(true);
   await page.locator('#pause').click();
   const prepared=await page.evaluate(async()=>{
    const {create,equipWeapon,raisePassive,addEnemy,step}=await import('survivor/core.mjs');
    const {SAVE_KEY,serializeRun,restoreRun}=await import('survivor/save.mjs');
    const {UTILITY_EVOLUTIONS}=await import('survivor/utility-evolutions.mjs');
    const run=create(132,'weapon_em_pulse','mission_salvage','marine');run.nextSpawn=10**9;run.evolved=true;
    for(const id of ['weapon_acid_neutralizer','weapon_sentry','weapon_mines','weapon_apc_support']){
     if(!equipWeapon(run,id))throw new Error('Offline protocol setup failed: '+id);
     run.supportWeapons.find(w=>w.weaponId===id).evolved=true;
    }
    for(let n=0;n<3;n++)if(!raisePassive(run,'passive_circuits'))throw new Error('Offline Circuits setup failed');
    for(const offset of [90,200,310])if(!addEnemy(run,'security_synth',run.p.x+offset,run.p.y))throw new Error('Offline synthetic setup failed');
    run.acid.push({x:run.p.x,y:run.p.y,r:12,until:1000});step(run,{x:1});
    const facts=s=>({shieldTicks:s.acidShieldUntil-s.tick,sentries:s.sentries.length,
     channels:s.sentries.map(t=>t.channel),expirations:s.sentries.map(t=>t.expires),
     mines:s.mines.length,strikeTimes:s.strikes.map(a=>a.at),
     empLinks:s.effects.filter(e=>e.kind==='emp_chain').length,stunned:s.enemies.filter(e=>e.stunUntil>s.tick).length,
     evolved:s.supportWeapons.filter(w=>w.evolved).map(w=>w.weaponId)});
    const state=facts(run);
    if(state.shieldTicks!==UTILITY_EVOLUTIONS.shieldTicks||state.sentries!==2||state.mines!==1||state.strikeTimes.length!==3||state.empLinks!==2||state.stunned!==3)
     throw new Error('Offline protocol activation differed: '+JSON.stringify(state));
    run.paused=true;const raw=serializeRun(run),restored=restoreRun(raw);
    if(serializeRun(restored)!==raw)throw new Error('Offline active-protocol round-trip differed');
    // Both branches consume the same simulation inputs after restoring transient effects.
    run.paused=restored.paused=false;
    for(let n=0;n<30;n++){step(run);step(restored);}
    if(serializeRun(restored)!==serializeRun(run))throw new Error('Offline protocol continuation differed');
    localStorage.setItem(SAVE_KEY,raw);return {state,raw,continuationTicks:30};
   });
   await page.locator('#load').click();await page.waitForFunction(()=>document.querySelector('#save-status').textContent==='Partie restaurée.');
   await page.locator('#resume').waitFor({state:'visible'});await page.locator('#save').click();
   const loaded=await page.evaluate(async()=>{
    const {SAVE_KEY,serializeRun,restoreRun}=await import('survivor/save.mjs');const raw=localStorage.getItem(SAVE_KEY),run=restoreRun(raw);
    return {raw:serializeRun(run),paused:run.paused,shieldTicks:run.acidShieldUntil-run.tick,channels:run.sentries.map(t=>t.channel)};
   });
   assert.equal(loaded.raw,prepared.raw);assert.equal(loaded.paused,true);assert.equal(loaded.shieldTicks,120);assert.deepEqual(loaded.channels,['A','B']);
   assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
   protocolRows.push({viewport:[width,height],embeddedProtocolImports:'PASS',activeSaveRoundTrip:'PASS',pausedUiLoadAndSave:'PASS',deterministicContinuationTicks:prepared.continuationTicks,protocols:prepared.state,errors,externalOrCompanionRequests:requests});
   await context.close();
  }
  for(const [width,height] of viewports)for(const type of ['world','core']){
   const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'}),page=await context.newPage(),errors=[],requests=[];
   const isWorld=type==='world',saveKey=isWorld?'aliens-survivor-expedition-1-hadley-horde':'aliens-survivor-prototype-v1';
   const current=isWorld?worldCurrent:coreCurrent,old=JSON.stringify(isWorld?worldOld:coreOld),fresh=newProfile();
   await page.addInitScript(({profileKey,profile,key,raw})=>{localStorage.setItem(profileKey,JSON.stringify(profile));localStorage.setItem(key,raw);localStorage.setItem('as-offline-hadley-result','complete');},{profileKey:PROFILE_KEY,profile:fresh,key:saveKey,raw:current});
   const url=origin+'/offline/Aliens-Survivor'+(isWorld?'-Expeditions':'')+'.html';
   page.on('pageerror',e=>errors.push(e.message));
   page.on('request',r=>{if(/^https?:/.test(r.url())&&r.url().split('?')[0]!==url)requests.push(r.url());});
   await page.goto(url+(isWorld?'?monde=hadley-horde':'?contrat=mission_salvage&reprendre=1'));await context.setOffline(true);
   await page.locator(isWorld?'#world-access-note':'#access-lock-message').waitFor({state:'visible'});
   assert.match(await page.locator(isWorld?'#world-access-note':'#access-lock-message').textContent(),/Gagner une Survie/);
   assert.equal(await page.evaluate(key=>localStorage.getItem(key),saveKey),current,'denied current save remains intact');
   if(isWorld)assert.equal(new URL(page.url()).searchParams.get('monde'),'hadley');
   await page.evaluate(({key,raw})=>localStorage.setItem(key,raw),{key:saveKey,raw:old});
   if(isWorld){
    await page.evaluate(()=>dispatchEvent(new Event('focus')));await page.selectOption('#world-select','hadley-horde');
    await page.locator('#pause').click();await page.locator('#save').click();
    assert.equal(await page.locator('#restart').isDisabled(),true,'legacy world continuation does not authorize reset');
   }else{
    await page.locator('#deployment-load').click();await page.waitForFunction(()=>document.querySelector('#save-status').textContent==='Partie restaurée.');
    await page.locator('#resume').waitFor({state:'visible'});await page.locator('#save').click();
   }
   const resumed=await page.evaluate(async({key,isWorld})=>{
    const {loadProfile}=await import('survivor/meta.mjs');const {profile}=loadProfile(localStorage),doc=JSON.parse(localStorage.getItem(key));
    return {accessVersion:isWorld?doc.accessVersion:doc.run.accessVersion,wins:profile.progression.wins,grants:profile.progression.grants};
   },{key:saveKey,isWorld});
   assert.deepEqual(resumed,{accessVersion:132,wins:[],grants:[]});
   assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
   gateRows.push({type,viewport:[width,height],profileVersion:4,currentSaveDeniedAndPreserved:'PASS',legacySaveResumeOnly:'PASS',offlineResultGrantsNoAccess:'PASS',resumed,errors,externalOrCompanionRequests:requests});
   await context.close();
  }
  console.log(JSON.stringify({version:'1.38',browser:browser.version(),scope:'Local HTTP load then disconnected context; direct file:// not tested. Legacy v3 compatibility profiles and synthetic v4 profiles/saves exercise access gates without inventing wins. Chest and protocol setups are synthetic through embedded modules. UI load/save/cancel/choice are exercised; protocol continuation is an embedded-module fixture.',rows,endlessRows,huntRows,chestRows,protocolRows,gateRows},null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
