// Browser acceptance for difficulty selection, saved runs, daily/practice rules and Endless locks.
// node scripts/test_gameplay_v130.cjs [origin] [chromium]
// Fixtures use public profile/save APIs in a fresh browser context; no personal storage is touched.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const origin=process.argv[2]||'http://127.0.0.1:8765';
const ENDLESS='mission_survival_endless';

async function saved(page){
  return page.evaluate(async()=>{
    const {SAVE_KEY}=await import(new URL('./save.mjs',location.href));
    return JSON.parse(localStorage.getItem(SAVE_KEY));
  });
}
async function pauseAndSave(page){
  await page.waitForFunction(()=>!document.querySelector('#field-console').open);
  await page.locator('#pause').click();
  await page.locator('#save').click();
  return saved(page);
}
async function deployment(page){
  if(!await page.locator('#mission').isVisible())
    await page.locator('[data-screen="deployment"]:visible').click();
}
function observe(page){
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))errors.push(r.status()+' '+r.url());});
  page.on('requestfailed',r=>{if(!r.url().endsWith('favicon.ico'))errors.push('requestfailed '+r.url());});
  return errors;
}

(async()=>{
 const browser=await chromium.launch({executablePath:process.argv[3]||undefined,headless:true}),results=[];
 try{
  for(const [width,height] of [[1440,900],[390,844],[844,390]]){
   const context=await browser.newContext({viewport:{width,height},hasTouch:width<500,reducedMotion:'reduce'});
   if(height<500)await context.addInitScript(()=>{
     window.__qaPad={connected:true,mapping:'standard',index:0,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0,touched:false}))};
     Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[window.__qaPad]});
   });
   const page=await context.newPage(),errors=observe(page);
   try{
    await page.goto(origin+'/prototype/index.html');
    await page.locator('#difficulty').waitFor({state:'visible'});
    const definitions=await page.evaluate(async()=>{
      const {DIFFICULTIES,DEFAULT_DIFFICULTY}=await import(new URL('./difficulty.mjs',location.href));
      return {default:DEFAULT_DIFFICULTY,items:DIFFICULTIES.map(({id,label})=>({id,label}))};
    });
    assert.equal(definitions.default,'colonial');
    assert.deepEqual(definitions.items.map(d=>d.id),['recruit','colonial','veteran','nightmare']);
    assert.equal(await page.locator('#difficulty option').count(),4);
    assert.ok(await page.locator('#mission option[value="'+ENDLESS+'"]').isDisabled(),'fresh profile must lock Endless');
    assert.ok(await page.locator('#endless-lock-message').isVisible());
    await page.selectOption('#mission','mission_survival');
    for(const def of definitions.items){
      await page.selectOption('#difficulty',def.id);
      assert.ok((await page.locator('#difficulty-summary').textContent()).trim().length>20);
      const preference=await page.evaluate(async()=>{
        const {PROFILE_KEY}=await import(new URL('./meta.mjs',location.href));
        return JSON.parse(localStorage.getItem(PROFILE_KEY)).choices.difficulty;
      });
      assert.equal(preference,def.id,'difficulty choice must persist before deployment');
    }
    if(height<500){
      await page.selectOption('#difficulty','colonial');await page.locator('#difficulty').focus();
      await page.waitForTimeout(100);
      await page.evaluate(()=>{window.__qaPad.buttons[15]={pressed:true,value:1,touched:true};});
      await page.waitForFunction(()=>document.querySelector('#difficulty').value==='veteran');
      await page.evaluate(()=>{window.__qaPad.buttons[15]={pressed:false,value:0,touched:false};});
      await page.waitForTimeout(100);
      await page.locator('#mission').focus();
      await page.evaluate(()=>{window.__qaPad.buttons[15]={pressed:true,value:1,touched:true};});
      await page.waitForFunction(()=>document.querySelector('#mission').value==='mission_survival_apc');
      await page.evaluate(()=>{window.__qaPad.buttons[15]={pressed:false,value:0,touched:false};});
      await page.waitForTimeout(100);
      await page.selectOption('#mission','mission_survival');
      await page.selectOption('#difficulty','nightmare');
    }
    await page.locator('#restart').click();
    await page.waitForFunction(()=>document.querySelector('#contract-name').textContent.includes('Cauchemar'));
    const nightmare=await pauseAndSave(page);
    assert.equal(nightmare.run.difficulty,'nightmare');
    await deployment(page);await page.selectOption('#difficulty','recruit');
    await page.locator('#restart').click();
    await page.waitForFunction(()=>document.querySelector('#contract-name').textContent.includes('Recrue'));
    await page.locator('#pause').click();await deployment(page);
    // The old Nightmare save remains untouched: neither a new deployment nor its
    // title may silently rewrite it. Loading it must update the same-mission HUD.
    await page.locator('#deployment-load').click();
    await page.waitForFunction(()=>document.querySelector('#difficulty').value==='nightmare');
    await page.waitForFunction(()=>document.querySelector('#contract-name').textContent.includes('Cauchemar'));
    await deployment(page);await page.selectOption('#mission','mission_egg_drill');
    assert.ok(await page.locator('#difficulty').isDisabled());
    assert.equal(await page.inputValue('#difficulty'),'colonial');
    await page.locator('#restart').click();
    const practice=await pauseAndSave(page);
    assert.equal(practice.run.difficulty,'colonial');

    // A run save does not itself grant the mode unlock. Failure must preserve the
    // current practice run, rather than replacing it before showing an error.
    await page.evaluate(async()=>{
      const {create}=await import(new URL('./core.mjs',location.href));
      const {SAVE_KEY,serializeRun}=await import(new URL('./save.mjs',location.href));
      localStorage.setItem(SAVE_KEY,serializeRun(create(132,'weapon_m41a','mission_survival_endless')));
    });
    await page.locator('#load').click();
    assert.match(await page.locator('#save-status').textContent(),/Infini|infini|débloq|verrou/);
    await page.locator('#save').click();
    assert.equal((await saved(page)).run.missionId,'mission_egg_drill','denied Endless save must preserve current run');

    // A direct URL must respect the same lock as the disabled menu option.
    await page.goto(origin+'/prototype/index.html?contrat='+ENDLESS);
    await page.locator('#endless-lock-message').waitFor({state:'visible'});
    assert.notEqual(await page.inputValue('#mission'),ENDLESS);
    assert.ok(await page.locator('#field-console').evaluate(el=>el.open));
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'horizontal overflow');
    await page.screenshot({path:`/tmp/gameplay-v130-${width}x${height}.png`});
    assert.deepEqual(errors,[]);
    results.push({width,height,difficultyChoices:4,savedDifficulty:'nightmare',practice:'colonial',endlessLocked:true,
      lockedSavePreservesRun:true,directUrlLocked:true,gamepad:height<500?'PASS':'NOT_ASSESSED',errors});
   }finally{await context.close();}
  }

  const context=await browser.newContext({viewport:{width:1440,height:900}}),page=await context.newPage(),errors=observe(page);
  try{
   await page.goto(origin+'/prototype/index.html');
   const fixtures=await page.evaluate(async()=>{
    const meta=await import(new URL('./meta.mjs',location.href)),core=await import(new URL('./core.mjs',location.href));
    const p=meta.newProfile(),winner=core.create(130,'weapon_m41a','mission_survival');
    winner.state='won';winner.tick=1500*60;winner.bossDefeated=true;winner.terminal.activated=true;
    meta.settleRun(p,winner);
    if(!p.unlocks.includes('mode:endless'))throw Error('winning Hadley must unlock Endless');
    p.choices.difficulty='veteran';meta.saveProfile(localStorage,p);

    // Score-only must also suppress unrelated and chained unlocks, not merely credits.
    const endings=[];
    for(const state of ['dead','won']){
      const witness=meta.newProfile();witness.unlocks.push('crew:dwayne_hicks','weapon:weapon_m240');
      const before=JSON.stringify({credits:witness.credits,earned:witness.earned,unlocks:witness.unlocks,dossiers:witness.dossiers,ranks:witness.ranks});
      const infinite=core.create(131,'weapon_m41a','mission_survival_endless');
      infinite.state=state;infinite.tick=5400*60;infinite.kills=2000;infinite.p.level=40;
      const outcome=meta.settleRun(witness,infinite);
      const after=JSON.stringify({credits:witness.credits,earned:witness.earned,unlocks:witness.unlocks,dossiers:witness.dossiers,ranks:witness.ranks});
      endings.push({state,scoreOnly:before===after,score:outcome?.score,credits:outcome?.credits});
    }
    return {unlocked:p.unlocks.includes('mode:endless'),endings};
   });
   assert.ok(fixtures.unlocked);
   for(const ending of fixtures.endings){assert.ok(ending.scoreOnly,ending.state);assert.ok(ending.score>0);assert.equal(ending.credits,0);}
   await page.goto(origin+'/prototype/index.html');
   assert.equal(await page.locator('#mission option[value="'+ENDLESS+'"]').isDisabled(),false);
   await page.selectOption('#mission',ENDLESS);
   assert.equal(await page.inputValue('#difficulty'),'veteran');
   await page.locator('#restart').click();
   await page.waitForFunction(()=>document.querySelector('#contract-name').textContent.includes('Infini'));
   const infiniteSave=await pauseAndSave(page);
   assert.equal(infiniteSave.run.missionId,ENDLESS);assert.equal(infiniteSave.run.difficulty,'veteran');

   await page.locator('[data-screen="controls"]:visible').click();
   await page.locator('#meta-panel > summary').click();
   await page.locator('#daily-start').click();
   await page.waitForFunction(()=>!document.querySelector('#field-console').open);
   await page.waitForTimeout(180);
   const daily=await pauseAndSave(page);
   assert.equal(daily.run.missionId,'mission_survival');assert.equal(daily.run.difficulty,'colonial');assert.ok(daily.run.rules.daily);
   assert.ok(daily.run.tick>0,'daily deployment must run before the user pauses it');
   assert.deepEqual(errors,[]);
   results.push({unlockedEndless:fixtures.unlocked,scoreOnly:fixtures.endings,infiniteDifficulty:infiniteSave.run.difficulty,dailyDifficulty:daily.run.difficulty,dailyStartsLive:daily.run.tick>0,errors});
  }finally{await context.close();}
  console.log(JSON.stringify({version:'1.30',browser:browser.version(),results,scope:'automated browser acceptance with fresh local fixtures, not a balance playtest'},null,2));
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
