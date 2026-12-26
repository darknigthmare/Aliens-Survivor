// node scripts/test_dropship_gear_ui_v149.cjs <output> [origin] [--offline]
// Real expedition controls, pause and saved airborne/landed restoration.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const out=process.argv[2],origin=process.argv[3]||'http://localhost:8176',offline=process.argv.includes('--offline');assert.ok(out);
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const {hadley}=await import(path.resolve('prototype/world-hadley.mjs'));
 const {beginWorld,encodeWorld,decodeWorld}=await import(path.resolve('prototype/world-engine.mjs'));
 const {newProfile,PROFILE_KEY}=await import(path.resolve('prototype/meta.mjs'));
 const key='aliens-survivor-expedition-1-hadley',profile=newProfile();
 const fixture=beginWorld(hadley),index=fixture.vehicles.findIndex(v=>v.kind==='dropship');
 fixture.seat=index;fixture.player.x=fixture.vehicles[index].x;fixture.player.y=fixture.vehicles[index].y;
 assert.ok(decodeWorld(encodeWorld(fixture),hadley));
 const blocked=structuredClone(fixture),wall=hadley.zones.find(z=>z.id==='lv426').walls[0];
 blocked.vehicles[index].airborne=true;blocked.vehicles[index].x=wall[0]+wall[2]/2;blocked.vehicles[index].y=wall[1]+wall[3]/2;
 blocked.player.x=blocked.vehicles[index].x;blocked.player.y=blocked.vehicles[index].y;
 assert.ok(decodeWorld(encodeWorld(blocked),hadley));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'}),reports=[];
 try{
  for(const [width,height] of [[1440,900],[390,844]]){
   const context=await browser.newContext({viewport:{width,height},hasTouch:width<900,isMobile:width<900,deviceScaleFactor:width<900?2:1}),page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(String(e)));
   if(!offline)await page.route('**/*',r=>{
    const u=new URL(r.request().url()),file=u.pathname.slice(1);
    if(u.origin!==origin||!/^prototype\/[a-z\d_.\/-]+\.(mjs|html|css|json|svg)$|^assets\/[a-z\d_.\/-]+\.(png|webp|wav|svg)$/i.test(file))return r.abort();
    return r.fulfill({path:file,contentType:({'.mjs':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.wav':'audio/wav','.svg':'image/svg+xml'})[path.extname(file)]});
   });
   await page.addInitScript(({key,raw,profileKey,profile})=>{
    if(!localStorage.getItem('gear149-fixture')){localStorage.setItem(key,raw);localStorage.setItem(profileKey,JSON.stringify(profile));localStorage.setItem('gear149-fixture','1');localStorage.setItem('as-volume','0');localStorage.setItem('as-reduced-fx','0')}
   },{key,raw:encodeWorld(fixture),profileKey:PROFILE_KEY,profile});
   const entry=offline?'/Aliens-Survivor-Expeditions.html':'/prototype/expedition.html';
   await page.goto(origin+entry+'?monde=hadley',{waitUntil:'networkidle'});
   // The module import is the same source module used by the live page. Offline
   // bundles expose it via their import map rather than a second module copy.
   const moduleName=offline?'survivor/world-dropship-gear.mjs':'/prototype/world-dropship-gear.mjs';
   const read=()=>page.evaluate(async name=>(await import(name)).dropshipGearMetrics(),moduleName);
   const wait=async phase=>{
    const deadline=Date.now()+12000;let current;
    while(Date.now()<deadline){current=await read();if(current.lastDraw?.phase===phase)return current;await page.waitForTimeout(35)}
    throw Error('Expected '+phase+'; '+JSON.stringify(current));
   };
   const fly=()=>width<900?page.locator('[data-act="fly"]').click():page.keyboard.press('f');
   const pause=async()=>{await page.keyboard.press('Escape');await page.locator('#field-pause').waitFor({state:'visible'});await page.waitForTimeout(70)};
   const resume=()=>page.locator('#resume').click();
   const save=async()=>{await page.locator('#save').click();return page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key)};
   const snapshots=[];
   await wait('landed');snapshots.push({label:'initial',...(await read()).lastDraw});
   await page.screenshot({path:path.join(out,'gear-landed-'+width+'.png')});
   await fly();await wait('retracting');await page.waitForTimeout(260);await pause();
   const stopped=(await read()).lastDraw;assert.equal(stopped.airborne,true);assert.ok(stopped.lift>0&&stopped.lift<=1.2);
   await page.waitForTimeout(150);assert.deepEqual((await read()).lastDraw,stopped);
   const takeoffSave=await save();assert.equal(takeoffSave.vehicles[index].airborne,true);
   assert.deepEqual(Object.keys(takeoffSave.vehicles[index]).sort(),Object.keys(fixture.vehicles[index]).sort());
   snapshots.push({label:'takeoff-paused',...stopped});await resume();await wait('stowed');
   await page.screenshot({path:path.join(out,'gear-flight-'+width+'.png')});
   await pause();const airborneSave=await save();assert.equal(airborneSave.vehicles[index].airborne,true);
   await page.reload({waitUntil:'networkidle'});await wait('stowed');
   snapshots.push({label:'airborne-restored',...(await read()).lastDraw});
   await fly();await wait('extending');await page.waitForTimeout(250);await pause();
   const descending=(await read()).lastDraw;assert.equal(descending.airborne,false);assert.ok(descending.deployment>0);
   await page.waitForTimeout(150);assert.deepEqual((await read()).lastDraw,descending);
   snapshots.push({label:'landing-paused',...descending});await page.screenshot({path:path.join(out,'gear-landing-pause-'+width+'.png')});
   await resume();const landed=(await wait('landed')).lastDraw;assert.equal(landed.deployment,1,JSON.stringify(landed));assert.equal(landed.contact,1,JSON.stringify(landed));assert.equal(landed.lift,0,JSON.stringify(landed));
   await pause();const landedSave=await save();assert.equal(landedSave.vehicles[index].airborne,false);
   assert.ok(decodeWorld(JSON.stringify(landedSave),hadley));
   await page.reload({waitUntil:'networkidle'});await wait('landed');snapshots.push({label:'landed-restored',...(await read()).lastDraw});
   // Reduced-effects controls in the actual pause menu choose canonical poses.
   await pause();await page.locator('#field-pause details').filter({has:page.locator('#reduced')}).locator('summary').click();
   await page.locator('#reduced').check();await resume();await fly();await wait('stowed');
   assert.equal((await read()).lastDraw.deployment,0);await fly();await wait('landed');
   assert.equal((await read()).lastDraw.contact,1);
   // Seed a valid airborne save over a solid building, then use the real F/tap
   // action. The existing collision gate must keep the craft and gear in flight.
   await page.evaluate(({key,raw})=>{localStorage.setItem(key,raw);localStorage.setItem('as-reduced-fx','0')},{key,raw:encodeWorld(blocked)});
   await page.reload({waitUntil:'networkidle'});await wait('stowed');await fly();
   await page.waitForFunction(()=>document.querySelector('#toast').textContent.includes('aire dégagée'));
   assert.equal((await read()).lastDraw.phase,'stowed');assert.equal((await read()).lastDraw.airborne,true);
   const metrics=await read();assert.ok(metrics.meshes<=48);assert.equal(metrics.imageCache,0);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);
   reports.push({width,height,offline,seededPilot:true,snapshots,pausedStable:true,airborneAndLandedRestored:true,reducedControls:true,blockedLandingRejected:true,saveKeysUnchanged:true,metrics,errors});
   await context.close();
  }
  fs.writeFileSync(path.join(out,'gear-ui.json'),JSON.stringify({browser:browser.version(),reports},null,2)+'\n');
  console.log('PASS real expedition in 2 formats: lift, fold, pause, landed/airborne save restoration, reduced effects and blocked landing');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
