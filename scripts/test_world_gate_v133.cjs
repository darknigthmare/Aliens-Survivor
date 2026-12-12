// Serve repository or dist; optional helper-root overlays unmerged profile/progression modules.
// node scripts/test_world_gate_v133.cjs http://127.0.0.1:8767 /usr/bin/chromium [helper-root]
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const root=path.resolve(__dirname,'..'),helperRoot=path.resolve(process.argv[4]||root),origin=process.argv[2]||'http://127.0.0.1:8765';
 const {newProfile,PROFILE_KEY,loadProfile,validProfile}=await import(pathToFileURL(helperRoot+'/prototype/meta.mjs'));
 const {beginWorld,encodeWorld}=await import(pathToFileURL(root+'/prototype/world-engine.mjs'));
 const {hadleyHorde}=await import(pathToFileURL(root+'/prototype/world-horde.mjs'));
 const fresh=newProfile(),winner=newProfile();winner.progression.wins.push('F86');assert.ok(validProfile(winner));
 const oldProfile=structuredClone(fresh);delete oldProfile.progression;oldProfile.version=3;
 if(!oldProfile.unlocks.includes('crew:rain_carradine'))oldProfile.unlocks.push('crew:rain_carradine');
 const sample=beginWorld(hadleyHorde);sample.tick=10;sample.time=sample.horde.elapsed=10/60;
 const current=encodeWorld(sample),old=JSON.parse(current);delete old.accessVersion;
 const key='aliens-survivor-expedition-1-hadley-horde',rows=[];
 const overlay=Object.fromEntries(['meta.mjs','progression.mjs'].map(file=>[file,fs.readFileSync(path.join(helperRoot,'prototype',file),'utf8')]));
 const browser=await chromium.launch({executablePath:process.argv[3]||undefined,headless:true});
 async function pageFor(width,height,profile,saved=null){
  const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'}),page=await context.newPage(),errors=[];
  if(helperRoot!==root)for(const [file,body]of Object.entries(overlay))await page.route('**/prototype/'+file,route=>route.fulfill({contentType:'text/javascript',body}));
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))errors.push(r.status()+' '+r.url());});
  await page.addInitScript(({profileKey,profile,key,saved})=>{
   if(!sessionStorage.getItem('gate-fixture')){localStorage.setItem(profileKey,JSON.stringify(profile));localStorage.setItem('as-offline-hadley-result','complete');if(saved!==null)localStorage.setItem(key,saved);sessionStorage.setItem('gate-fixture','1');}
  },{profileKey:PROFILE_KEY,profile,key,saved});
  return {context,page,errors};
 }
 try{
  for(const [width,height]of [[1440,900],[390,844],[844,390]]){
   let t=await pageFor(width,height,fresh);
   await t.page.goto(origin+'/prototype/accueil.html?menu=1');await t.page.locator('#main-map').click();
   const h=t.page.locator('a[href*="monde=hadley-horde"]');await h.waitFor({state:'visible'});
   assert.equal(await h.getAttribute('aria-disabled'),'true');assert.match(await h.locator('.access-reason').textContent(),/Gagner une Survie/);
   assert.equal(await t.page.locator('#dest-hadley').getAttribute('aria-disabled'),'false');
   const before=t.page.url();await h.click({force:true});assert.equal(t.page.url(),before);
   await h.focus();await t.page.keyboard.press('Enter');assert.equal(t.page.url(),before);
   assert.equal(await h.locator('.access-reason').isVisible(),true);
   await t.page.screenshot({path:`/tmp/world-gate-v133-menu-${width}x${height}.png`});
   assert.deepEqual(t.errors,[]);await t.context.close();

   t=await pageFor(width,height,fresh,current);
   await t.page.goto(origin+'/prototype/expedition.html?monde=hadley-horde#as-offline-hadley-result=complete');
   await t.page.locator('#field-pause').waitFor({state:'visible'});
   assert.equal(new URL(t.page.url()).searchParams.get('monde'),'hadley');
   assert.match(await t.page.locator('#world-access-note').textContent(),/Gagner une Survie/);
   await t.page.locator('#world-access-note').scrollIntoViewIfNeeded();assert.equal(await t.page.locator('#world-access-note').isVisible(),true);
   await t.page.screenshot({path:`/tmp/world-gate-v133-world-${width}x${height}.png`});
   assert.equal(await t.page.locator('#world-select option[value="hadley-horde"]').isDisabled(),true);
   assert.equal(await t.page.evaluate(key=>localStorage.getItem(key),key),current,'a locked v133 save stays untouched');
   await t.page.evaluate(()=>{const select=document.querySelector('#world-select');select.value='hadley-horde';select.dispatchEvent(new Event('change'));});
   assert.equal(new URL(t.page.url()).searchParams.get('monde'),'hadley');
   const freeOptions=await t.page.locator('#world-select option').evaluateAll(options=>options.filter(o=>o.value!=='hadley-horde').every(o=>!o.disabled));assert.equal(freeOptions,true);
   assert.deepEqual(t.errors,[]);await t.context.close();

   t=await pageFor(width,height,fresh,JSON.stringify(old));
   await t.page.goto(origin+'/prototype/expedition.html?monde=hadley-horde');await t.page.locator('#pause').click();
   assert.equal(new URL(t.page.url()).searchParams.get('monde'),'hadley-horde');assert.equal(await t.page.locator('#restart').isDisabled(),true);
   await t.page.locator('#save').click();const legacySaved=await t.page.evaluate(key=>localStorage.getItem(key),key);
   assert.equal(JSON.parse(legacySaved).accessVersion,132);
   await t.page.evaluate(()=>document.querySelector('#reset').click());
   assert.equal(await t.page.evaluate(key=>localStorage.getItem(key),key),legacySaved,'legacy resume does not authorize reset');
   const noProof=await t.page.evaluate(async()=>{const {loadProfile}=await import('./meta.mjs');const {profile}=loadProfile(localStorage);return profile.progression;});
   assert.deepEqual(noProof.wins,[]);assert.deepEqual(noProof.grants,[]);
   assert.deepEqual(t.errors,[]);await t.context.close();

   t=await pageFor(width,height,winner,current);
   await t.page.goto(origin+'/prototype/expedition.html?monde=hadley-horde');await t.page.locator('#pause').click();
   assert.equal(await t.page.locator('#restart').isDisabled(),false);await t.page.locator('#save').click();
   const kept=await t.page.evaluate(key=>localStorage.getItem(key),key);
   await t.page.evaluate(({key,profile})=>{localStorage.setItem(key,JSON.stringify(profile));dispatchEvent(new StorageEvent('storage',{key,storageArea:localStorage}));},{key:PROFILE_KEY,profile:fresh});
   assert.equal(await t.page.locator('#resume').isDisabled(),true);assert.equal(await t.page.locator('#save').isDisabled(),true);
   await t.page.evaluate(()=>{document.querySelector('#resume').onclick();document.querySelector('#save').onclick();});
   assert.equal(await t.page.evaluate(key=>localStorage.getItem(key),key),kept);
   assert.match(await t.page.locator('#world-access-note').textContent(),/Gagner une Survie/);
   assert.deepEqual(t.errors,[]);await t.context.close();

   t=await pageFor(width,height,oldProfile);
   await t.page.goto(origin+'/prototype/expedition.html?monde=hadley-horde');await t.page.locator('#pause').click();
   assert.equal(new URL(t.page.url()).searchParams.get('monde'),'hadley-horde');assert.equal(await t.page.locator('#restart').isDisabled(),false);
   const migrated=await t.page.evaluate(async()=>{const {loadProfile}=await import('./meta.mjs');return loadProfile(localStorage).profile;});
   assert.equal(migrated.version,4);assert.ok(migrated.progression.grants.includes('world:hadley-horde'));assert.deepEqual(migrated.progression.wins,[]);
   assert.deepEqual(t.errors,[]);await t.context.close();
   rows.push({viewport:[width,height],menuReasonAndKeyboard:'PASS',directUrlAndForgedOfflineLabel:'PASS',lockedSavePreserved:'PASS',legacyResumeOnly:'PASS',profileRevocation:'PASS',legacyProfilePermissionsWithoutWins:'PASS'});
  }
  console.log(JSON.stringify({version:'1.33',browser:browser.version(),helperOverlay:helperRoot!==root,fixture:'Synthetic fresh/winner/v3 profiles and current/legacy horde saves; no victory simulated.',rows},null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
