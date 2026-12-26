// node scripts/test_civilian_locomotion_ui_v149.cjs <capture-folder> [baseline]
// Real armory controls and restored F79 runs, served exclusively from local files.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const out=process.argv[2],base=process.argv[3];assert.ok(out);if(base)assert.match(base,/^[a-f0-9]{7,40}$/);
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const local=n=>import(path.resolve('prototype',n+'.mjs'));
 const {create,addEnemy,step}=await local('core'),{serializeRun,SAVE_KEY}=await local('save');
 const {newProfile,PROFILE_KEY}=await local('meta'),{newProgression}=await local('progression');
 const profile=newProfile();profile.progression=newProgression(true);
 const motions=[['strafe_left','-90',{y:-1}],['strafe_right','90',{y:1}],['backward','180',{x:-1}]];
 const saves=Object.fromEntries(motions.map(([motion,,input])=>{
  const run=create(1979,'weapon_nostromo_incinerator','mission_survival_f79','marine');
  addEnemy(run,'warrior',run.p.x+30,run.p.y);step(run,input);step(run,input);run.paused=true;run.nextSpawn=1e9;
  return [motion,serializeRun(run)];
 }));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'}),errors=[],reports=[];
 try{
  for(const phase of base?['before','after']:['after'])for(const [width,height] of [[1440,900],[390,844]]){
   const context=await browser.newContext({viewport:{width,height},hasTouch:width<900,reducedMotion:'reduce'}),page=await context.newPage();
   page.on('pageerror',e=>errors.push(String(e)));
   await page.route('**/*',r=>{
    const u=new URL(r.request().url()),file=u.pathname.slice(1);
    if(u.origin!=='http://localhost:8176'||!/^prototype\/[a-z\d_.\/-]+\.(mjs|html|css|json|svg)$|^assets\/[a-z\d_.\/-]+\.(png|webp|wav|svg)$/i.test(file))return r.abort();
    return r.fulfill({body:phase==='before'&&file.startsWith('prototype/')?execFileSync('git',['show',base+':'+file]):fs.readFileSync(file),contentType:({'.mjs':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.wav':'audio/wav','.svg':'image/svg+xml'})[path.extname(file)]});
   });
   await page.addInitScript(({key,profile})=>{
    localStorage.setItem(key,JSON.stringify(profile));localStorage.setItem('as-volume','0');localStorage.setItem('as-reduced-fx','1');
    window.pendingImages=new Set();window.Image=class extends Image{constructor(...a){super(...a);window.pendingImages.add(this);for(const type of ['load','error'])this.addEventListener(type,()=>window.pendingImages.delete(this))}};
   },{key:PROFILE_KEY,profile});
   const decoded=()=>page.waitForFunction(()=>[...window.pendingImages].every(im=>!im.getAttribute('src')||im.complete));
   await page.goto('http://localhost:8176/prototype/galerie-marine.html');await decoded();
   await page.selectOption('#gear','weapon_nostromo_incinerator');
   let cosmeticChecks=0,gaitChecks=0;
   for(const costume of ['nostromo_dallas','nostromo_brett','nostromo_parker','nostromo_lambert']){
    await page.selectOption('#costume',costume);
    for(const [motion,travel] of motions){
     await page.selectOption('#travel',travel);await decoded();
     assert.equal(await page.evaluate(()=>localStorage.getItem('as-nostromo-costume')),costume);
     assert.ok(!/NaN/.test(await page.locator('#phase').innerText()));cosmeticChecks++;
    }
   }
   for(const [motion,travel] of motions){
    await page.selectOption('#travel',travel);const images=new Set();
    for(let i=0;i<8;i++){
     await page.locator('#next').click();await decoded();
     images.add(await page.locator('#actual').evaluate(el=>el.toDataURL()));gaitChecks++;
    }
    assert.equal(images.size,8,'eight UI-controlled appuis for '+motion);
    if(phase==='after')assert.match(await page.locator('#phase').innerText(),/Pas latéral|Recul/);
    await page.screenshot({path:path.join(out,'gallery-'+motion+'-'+phase+'-'+width+'.png')});
   }
   const restored=[];
   for(const [motion] of motions){
    await page.evaluate(({key,raw})=>localStorage.setItem(key,raw),{key:SAVE_KEY,raw:saves[motion]});
    await page.goto('http://localhost:8176/prototype/index.html?contrat=mission_survival_f79&reprendre=1');
    await page.waitForFunction(()=>document.querySelector('#save-status')?.textContent.includes('restaurée'));await decoded();
    await page.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(x=>x.close());document.querySelector('#field-console').style.display='none'});
    const state=await page.evaluate(async key=>{
     const {restoreRun}=await import('/prototype/save.mjs'),{marineLayers}=await import('/prototype/marine.mjs');
     const run=restoreRun(localStorage.getItem(key));return {crewId:run.crewId,pose:marineLayers(run),costume:localStorage.getItem('as-nostromo-costume')};
    },SAVE_KEY);
    assert.equal(state.crewId,'marine');assert.equal(state.costume,'nostromo_lambert');
    if(phase==='after')assert.ok(state.pose.legs.startsWith(motion+'_'));
    await page.screenshot({path:path.join(out,'survival-'+motion+'-'+phase+'-'+width+'.png')});restored.push({motion,pose:state.pose.legs});
   }
   reports.push({phase,width,height,cosmeticChecks,gaitChecks,restored});await context.close();
  }
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(out,'civilian-locomotion-ui.json'),JSON.stringify({browser:browser.version(),base:base||null,scope:'Real gallery controls; reduced animation; F79 saves prepared by actual core.step shots/input, then restored through the UI. No physical-device claim.',reports,errors},null,2)+'\n');
  console.log('PASS',reports.length,'formats/phases, real gallery appuis and restored F79 locomotion');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1;});
