// node scripts/test_reload_ui_v148.cjs <output> [origin] [chromium] [--offline]
// Real armory controls and restored, paused Survie runs; no public server.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const out=process.argv[2],origin=process.argv[3]||'http://localhost:8176',offline=process.argv.includes('--offline');
assert.ok(out);fs.mkdirSync(out,{recursive:true});
const profiles=[['weapon_auriga_pistol','annalee_call','mission_survival_f97','betty'],['weapon_covenant_rifle','walter','mission_survival_c17','covenant']];
(async()=>{
 const browser=await chromium.launch({executablePath:process.argv[4]||'/usr/bin/chromium'}),errors=[],reports=[];
 try{
  const local=n=>import(path.resolve('prototype',n+'.mjs'));
  const {create,WEAPON_DEFS}=await local('core'),{serializeRun,SAVE_KEY}=await local('save');
  const {newProfile,PROFILE_KEY}=await local('meta'),{newProgression}=await local('progression');
  const profile=newProfile();profile.progression=newProgression(true);
  for(const [width,height] of [[1440,900],[390,844]]){
   const context=await browser.newContext({viewport:{width,height},hasTouch:width<900,reducedMotion:'reduce'}),page=await context.newPage();
   page.on('pageerror',e=>errors.push(String(e)));
   if(origin==='http://localhost:8176')await page.route('**/*',r=>{
    const u=new URL(r.request().url()),file=u.pathname.slice(1);
    if(u.origin!==origin||!/^prototype\/[a-z\d_.\/-]+\.(mjs|html|css|json|svg)$|^assets\/[a-z\d_.\/-]+\.(png|webp|wav|svg)$/i.test(file))return r.abort();
    return r.fulfill({path:file,contentType:({'.mjs':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.wav':'audio/wav','.svg':'image/svg+xml'})[path.extname(file)]});
   });
   await page.addInitScript(({key,profile})=>{localStorage.setItem(key,JSON.stringify(profile));localStorage.setItem('as-volume','0');localStorage.setItem('as-reduced-fx','1')},{key:PROFILE_KEY,profile});
   const armory=offline?'/offline/Aliens-Survivor-Marine.html':'/prototype/galerie-marine.html';
   await page.goto(origin+armory,{waitUntil:'networkidle'});
   await page.waitForFunction(()=>document.querySelector('#phase')?.textContent.length>0);
   await page.selectOption('#travel','idle');
   for(const [weapon,crew,,label] of profiles){
    await page.selectOption('#gear',weapon);await page.selectOption('#crew',crew);
    await page.locator('#reload-pose').check();
    assert.ok(await page.locator('#reload-progress-label').isVisible());
    assert.ok(await page.locator('#action').isDisabled());assert.ok(await page.locator('#next').isEnabled());
    const poses=new Set(),stages=[];
    for(const progress of [0,25,50,65,80,99]){
     await page.locator('#reload-progress').fill(String(progress));
     poses.add(await page.locator('#actual').evaluate(el=>el.toDataURL()));
     stages.push(await page.locator('#phase').innerText());
    }
    assert.equal(poses.size,5);assert.equal(new Set(stages).size,5);
    const pausedValue=await page.locator('#reload-progress').inputValue(),pausedPixels=await page.locator('#actual').evaluate(el=>el.toDataURL());
    await page.waitForTimeout(140);
    assert.equal(await page.locator('#reload-progress').inputValue(),pausedValue);
    assert.equal(await page.locator('#actual').evaluate(el=>el.toDataURL()),pausedPixels);
    await page.locator('#reload-progress').fill('0');await page.locator('#play').click();
    await page.waitForTimeout(160);assert.ok(Number(await page.locator('#reload-progress').inputValue())>0);
    await page.locator('#play').click();const stopped=Number(await page.locator('#reload-progress').inputValue());
    await page.locator('#next').click();assert.equal(Number(await page.locator('#reload-progress').inputValue()),(stopped+12.5)%100);
    assert.equal(await page.locator('#play').getAttribute('aria-pressed'),'false');
    await page.locator('#reload-progress').fill('65');await page.locator('#reload-progress').scrollIntoViewIfNeeded();
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.screenshot({path:path.join(out,'reload-gallery-'+label+'-'+width+'.png')});
    await page.locator('#reload-pose').uncheck();assert.ok(await page.locator('#reload-progress-label').isHidden());
   }
   const restored=[];
   for(const [weapon,crew,mission,label] of profiles){
    const run=create(148,weapon,mission,crew);run.paused=true;run.nextSpawn=1e9;run.tick=100;run.p.marineLastShot=-1;run.p.reload=WEAPON_DEFS[weapon].reload;
    const raw=serializeRun(run);
    await page.evaluate(({key,raw})=>localStorage.setItem(key,raw),{key:SAVE_KEY,raw});
    const game=offline?'/offline/Aliens-Survivor.html':'/prototype/index.html';
    await page.goto(origin+game+'?contrat='+mission+'&reprendre=1',{waitUntil:'networkidle'});
    await page.waitForFunction(()=>document.querySelector('#save-status')?.textContent.includes('restaurée'));
    await page.waitForTimeout(150);
    assert.equal(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY),raw);
    // Saving while paused preserves the actual reload tick and hero identity.
    await page.locator('#save').evaluate(el=>el.click());
    const initial=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).run,SAVE_KEY);
    assert.equal(initial.crewId,crew);assert.equal(initial.p.reload,run.p.reload);
    await page.locator('#resume').evaluate(el=>el.click());await page.waitForTimeout(100);
    await page.locator('#pause').evaluate(el=>el.click());await page.locator('#save').evaluate(el=>el.click());
    const resumed=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).run,SAVE_KEY);
    assert.equal(resumed.crewId,crew);assert.ok(resumed.p.reload<initial.p.reload&&resumed.p.reload>0);
    const remaining=resumed.p.reload;await page.waitForTimeout(140);await page.locator('#save').evaluate(el=>el.click());
    assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).run.p.reload,SAVE_KEY),remaining);
    await page.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(x=>x.close());document.querySelector('#field-console').style.display='none'});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.screenshot({path:path.join(out,'reload-survival-'+label+'-'+width+'.png')});
    restored.push({weapon,crew,initialReload:initial.p.reload,resumedReload:remaining,pausedStable:true});
   }
   reports.push({width,height,reducedMotion:true,reloadPoses:5,galleryPauseAndPlay:true,restored,offline});
   await context.close();
  }
  assert.deepEqual(errors,[]);fs.writeFileSync(path.join(out,'reload-ui.json'),JSON.stringify({browser:browser.version(),reports,errors},null,2)+'\n');
  console.log('PASS 2 formats, 2 reload profiles, gallery playback and real pause/save/resume');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1;});
