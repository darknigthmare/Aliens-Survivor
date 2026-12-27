// node scripts/test_civilian_interactions_ui_v150.cjs <capture-prefix> <baseline>
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const prefix=process.argv[2],base=process.argv[3];assert.ok(prefix);assert.match(base,/^[a-f0-9]{7,40}$/);
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'}),reports=[],errors=[];
 const folder=prefix+'-ui';fs.mkdirSync(folder,{recursive:true});
 try{
  for(const phase of ['before','after'])for(const [width,height] of [[1440,900],[390,844]]){
   const context=await browser.newContext({viewport:{width,height},hasTouch:width<900,reducedMotion:'reduce'}),page=await context.newPage(),modules=new Map();
   page.on('pageerror',e=>errors.push(String(e)));
   await page.addInitScript(()=>{
    localStorage.setItem('as-volume','0');localStorage.setItem('as-reduced-fx','0');
    window.images=[];window.Image=class extends Image{constructor(...a){super(...a);window.images.push(this)}};
   });
   await page.route('**/*',r=>{
    const u=new URL(r.request().url()),file=u.pathname.slice(1);
    if(u.origin!=='http://localhost:8176'||!/^prototype\/[a-z\d_.\/-]+\.(mjs|html|css|json|svg)$|^assets\/[a-z\d_.\/-]+\.(png|webp|wav|svg)$/i.test(file))return r.abort();
    const contentType=({'.mjs':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.wav':'audio/wav','.svg':'image/svg+xml'})[path.extname(file)];
    if(phase==='before'&&file.startsWith('prototype/')){if(!modules.has(file))modules.set(file,execFileSync('git',['show',base+':'+file]));return r.fulfill({contentType,body:modules.get(file)})}
    return r.fulfill({contentType,path:file});
   });
   const decoded=()=>page.waitForFunction(()=>window.images.every(im=>!im.getAttribute('src')||im.complete));
   await page.goto('http://localhost:8176/prototype/galerie-marine.html');await decoded();
   await page.selectOption('#gear','weapon_nostromo_incinerator');await page.selectOption('#costume','nostromo_lambert');
   let stageControls=0,headingControls=0;
   if(phase==='after'){
    for(const costume of ['nostromo_dallas','nostromo_brett','nostromo_parker','nostromo_lambert']){
     await page.selectOption('#costume',costume);
     for(const kind of ['door','pickup','protect']){
      await page.selectOption('#civilian-gesture',kind);
      for(const [index,tick] of [0,5,11,18,26,34,41].entries()){
       await page.locator('#civilian-time').evaluate((el,tick)=>{el.value=tick;el.dispatchEvent(new Event('input',{bubbles:true}))},tick);await decoded();stageControls++;
       assert.match(await page.locator('#phase').innerText(),new RegExp('Geste '+(index+1)+' / 7'));
      }
     }
    }
    for(const kind of ['door','pickup','protect']){
     await page.selectOption('#civilian-gesture',kind);await page.locator('#civilian-time').evaluate(el=>{el.value=18;el.dispatchEvent(new Event('input',{bubbles:true}))});
     for(const angle of [0,45,90,135,180,-135,-90,-45]){
      await page.locator('#angle').evaluate((el,value)=>{el.value=value;el.dispatchEvent(new Event('input',{bubbles:true}))},angle);await decoded();headingControls++;
     }
     await page.evaluate(()=>scrollTo(0,0));assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.screenshot({path:path.join(folder,'gallery-'+kind+'-'+phase+'-'+width+'.png')});
    }
    await page.selectOption('#civilian-gesture','door');await page.locator('#play').click();
    const initial=await page.locator('#civilian-time').inputValue();await page.waitForFunction(old=>document.querySelector('#civilian-time').value!==old,initial);await page.locator('#play').click();
    const stopped=await page.locator('#civilian-time').inputValue();await page.waitForTimeout(250);assert.equal(await page.locator('#civilian-time').inputValue(),stopped);
   }else{await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:path.join(folder,'gallery-'+phase+'-'+width+'.png')})}
   const setup=await page.evaluate(async()=>{
    const {create}=await import('/prototype/core.mjs'),{serializeRun,SAVE_KEY}=await import('/prototype/save.mjs'),{newProfile,PROFILE_KEY}=await import('/prototype/meta.mjs'),{newProgression}=await import('/prototype/progression.mjs');
    const profile=newProfile();profile.progression=newProgression(true);localStorage.setItem(PROFILE_KEY,JSON.stringify(profile));
    const run=create(1979,'weapon_nostromo_incinerator','mission_survival_f79','marine'),cache=run.cacheTerminals[0];
    run.p.x=cache.x+20;run.p.y=cache.y;run.terminal.activated=true;run.nextSpawn=1e9;run.paused=true;
    localStorage.setItem(SAVE_KEY,serializeRun(run));return {key:SAVE_KEY,cache:cache.id};
   });
   await page.goto('http://localhost:8176/prototype/index.html?contrat=mission_survival_f79&reprendre=1');
   await page.waitForFunction(()=>document.querySelector('#save-status')?.textContent.includes('restaurée'));await page.locator('#resume').click();await page.keyboard.press('e');
   if(phase==='after')await page.waitForFunction(()=>window.images.some(im=>im.src.includes('/nostromo_civilians/v151/interactions/')&&im.naturalWidth));
   await page.waitForTimeout(180);await page.keyboard.press('p');await page.locator('#save').click();
   const active=await page.evaluate(({key,id})=>{const run=JSON.parse(localStorage.getItem(key)).run;return {tick:run.tick,crew:run.crewId,claimed:run.cacheTerminals.find(c=>c.id===id).claimed,fields:Object.keys(run),costume:localStorage.getItem('as-nostromo-costume')}},{key:setup.key,id:setup.cache});
   assert.equal(active.crew,'marine');assert.equal(active.claimed,true);assert.equal(active.costume,'nostromo_lambert');assert.ok(active.fields.every(k=>!k.startsWith('civilian')));
   await page.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(x=>x.close());document.querySelector('#field-console').style.display='none'});
   await page.screenshot({path:path.join(folder,'survival-cache-'+phase+'-'+width+'.png')});await page.waitForTimeout(250);
   await page.evaluate(()=>document.querySelector('#field-console').style.display='');await page.locator('#save').click();
   const frozen=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).run.tick,setup.key);assert.equal(frozen,active.tick);
   await page.locator('#load').click();await page.waitForFunction(()=>document.querySelector('#save-status')?.textContent==='Partie restaurée.');
   const restored=await page.evaluate(async({key,after})=>{
    const {restoreRun}=await import('/prototype/save.mjs');const run=restoreRun(localStorage.getItem(key));
    const cue=after?(await import('/prototype/civilian-actions.mjs')).civilianAction(run):null;
    return {crew:run.crewId,claimed:run.cacheTerminals.filter(c=>c.claimed).length,cosmeticNeutral:cue===null};
   },{key:setup.key,after:phase==='after'});
   assert.equal(restored.crew,'marine');assert.equal(restored.claimed,1);assert.equal(restored.cosmeticNeutral,true);
   await page.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(x=>x.close());document.querySelector('#field-console').style.display='none'});await page.waitForTimeout(100);
   await page.screenshot({path:path.join(folder,'survival-restored-'+phase+'-'+width+'.png')});
   const protection=await page.evaluate(async key=>{
    const {create,addEnemy}=await import('/prototype/core.mjs'),{serializeRun}=await import('/prototype/save.mjs');
    const run=create(1979,'weapon_nostromo_incinerator','mission_survival_f79','marine');run.nextSpawn=1e9;run.paused=true;
    const enemy=addEnemy(run,'fr_big_chap',run.p.x+50,run.p.y);enemy.rWindup=4;enemy.rAngle=Math.PI;enemy.rReady=170;
    localStorage.setItem(key,serializeRun(run));return {hp:run.p.hp};
   },setup.key);
   await page.goto('http://localhost:8176/prototype/index.html?contrat=mission_survival_f79&reprendre=1');await page.waitForFunction(()=>document.querySelector('#save-status')?.textContent.includes('restaurée'));
   if(phase==='after')await page.waitForFunction(()=>window.images.some(im=>im.src.includes('/nostromo_civilians/v151/interactions/')&&im.naturalWidth));
   const protectState=await page.evaluate(async({key,after})=>{const {restoreRun}=await import('/prototype/save.mjs'),run=restoreRun(localStorage.getItem(key));return {hp:run.p.hp,kind:after?(await import('/prototype/civilian-actions.mjs')).civilianAction(run)?.kind:null}},{key:setup.key,after:phase==='after'});
   assert.equal(protectState.hp,protection.hp);if(phase==='after')assert.equal(protectState.kind,'protect');
   await page.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(x=>x.close());document.querySelector('#field-console').style.display='none'});await page.waitForTimeout(150);
   await page.screenshot({path:path.join(folder,'survival-protect-'+phase+'-'+width+'.png')});
   reports.push({phase,width,height,stageControls,headingControls,active,pausedTick:frozen,restored,protectState});await context.close();
  }
  assert.deepEqual(errors,[]);fs.writeFileSync(prefix+'-ui.json',JSON.stringify({browser:browser.version(),base,reports,errors,scope:'Real gallery controls and actual E cache activation through core.step; restored close-Warrior windup fixtures; no new fields or defense bonus. Synthetic fixture placement, not a physical-device test.'},null,2)+'\n');
  console.log('PASS4 phases/formats, gallery stages/headings, E cache gestures, pause/save/restore and windup protection');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1;});
