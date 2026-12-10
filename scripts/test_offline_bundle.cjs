// Serve the five build_standalone.py outputs in /offline, then disconnect each page.
// node scripts/test_offline_bundle.cjs http://127.0.0.1:8765 /usr/bin/chromium
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.argv[3]||undefined,headless:true});
 const origin=process.argv[2]||'http://127.0.0.1:8765',rows=[],endlessRows=[];
 const pages=[['Accueil','#title-enter'],['','#game'],['Expeditions','#screen'],['Marine','#large'],['Creatures','#specimen']];
 try{
  for(const [width,height] of [[1440,900],[390,844],[844,390]])for(const [name,selector] of pages){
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
  const profile=newProfile();profile.unlocks.push('mode:endless');profile.choices.difficulty='veteran';
  for(const [width,height] of [[1440,900],[390,844],[844,390]]){
   const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'}),page=await context.newPage(),errors=[],requests=[];
   await page.addInitScript(({key,profile})=>localStorage.setItem(key,JSON.stringify(profile)),{key:PROFILE_KEY,profile});
   const url=origin+'/offline/Aliens-Survivor.html';
   page.on('pageerror',e=>errors.push(e.message));
   page.on('request',r=>{if(/^https?:/.test(r.url())&&r.url().split('?')[0]!==url)requests.push(r.url());});
   await page.goto(url+'?contrat=mission_survival_endless');await context.setOffline(true);
   await page.waitForFunction(()=>document.querySelector('#contract-name').textContent.includes('Vétéran'));
   await page.locator('#pause').click();await page.locator('#save').click();
   const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('aliens-survivor-prototype-v1')));
   assert.equal(saved.run.missionId,'mission_survival_endless');assert.equal(saved.run.difficulty,'veteran');
   await page.locator('#load').click();await page.waitForFunction(()=>document.querySelector('#contract-name').textContent.includes('Infini'));
   assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
   endlessRows.push({viewport:[width,height],mission:saved.run.missionId,difficulty:saved.run.difficulty,saveAndResume:'PASS',errors,externalOrCompanionRequests:requests});
   await context.close();
  }
  console.log(JSON.stringify({version:'1.30',browser:browser.version(),scope:'Local HTTP load then disconnected context; direct file:// not tested',rows,endlessRows},null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
