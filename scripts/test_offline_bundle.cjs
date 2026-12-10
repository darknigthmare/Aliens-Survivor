// Serve the five build_standalone.py outputs in /offline, then disconnect each page.
// node scripts/test_offline_bundle.cjs http://127.0.0.1:8765 /usr/bin/chromium
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.argv[3]||undefined,headless:true});
 const origin=process.argv[2]||'http://127.0.0.1:8765',rows=[],endlessRows=[],huntRows=[],chestRows=[];
 const viewports=[[1440,900],[390,844],[844,390]];
 const pages=[['Accueil','#title-enter'],['','#game'],['Expeditions','#screen'],['Marine','#large'],['Creatures','#specimen']];
 try{
  for(const [width,height] of viewports)for(const [name,selector] of pages){
   const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'}),page=await context.newPage(),errors=[],requests=[];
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
   rows.push({page:name||'Game',viewport:[width,height],errors,externalOrCompanionRequests:requests});await context.close();
  }
  const {newProfile,PROFILE_KEY}=await import('../prototype/meta.mjs');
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
  console.log(JSON.stringify({version:'1.31',browser:browser.version(),scope:'Local HTTP load then disconnected context; direct file:// not tested. Chest setup is synthetic through embedded modules; cancellation and choice use the visible UI.',rows,endlessRows,huntRows,chestRows},null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
