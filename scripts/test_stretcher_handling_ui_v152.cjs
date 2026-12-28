// node scripts/test_stretcher_handling_ui_v152.cjs <output> [origin] [chromium] [--offline|--shared]
// Real cover/follow orders, stretcher pickup/cancel and saved ammunition clocks.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const out=process.argv[2],origin=process.argv[3]||'http://localhost:8176',shared=process.argv.includes('--shared'),offline=shared||process.argv.includes('--offline');assert.ok(out);
(async()=>{
 fs.mkdirSync(out,{recursive:true});const local=name=>import(path.resolve('prototype',name+'.mjs'));
 const {beginWorld,interact,encodeWorld,decodeWorld,clearSight,getZone}=await local('world-engine'),{hadley}=await local('world-hadley');
 const {mobilize}=await local('world-specialists'),{commandSquad}=await local('world-squad'),{toggleAmmo,magazine,reloadTime,capacity}=await local('world-ammo');
 const {SACHA}=await local('world-stretcher'),{newProfile,PROFILE_KEY}=await local('meta'),{newProgression}=await local('progression');
 const profile=newProfile();profile.progression=newProgression(true);
 const fixture=beginWorld(hadley);for(let i=0;i<3;i++)interact(hadley,fixture);mobilize(hadley,fixture);toggleAmmo(fixture);commandSquad(hadley,fixture,'follow');fixture.enemies.forEach(e=>e.hp=0);fixture.time=100;fixture.tick=6000;Object.assign(fixture.player,{x:SACHA.x,y:SACHA.y});
 fixture.squad.members.forEach((m,i)=>{Object.assign(m,{x:SACHA.x-3,y:SACHA.y-2+i,shotAt:-100});const clip=magazine(fixture,m);clip.left=0;clip.spares=3;clip.reload=reloadTime(m)});
 const raw=encodeWorld(fixture),key='aliens-survivor-expedition-1-hadley';assert.ok(decodeWorld(raw,hadley));
 const browser=await chromium.launch({executablePath:process.argv[4]||'/usr/bin/chromium'}),reports=[],errors=[];
 try{
  for(const [width,height]of[[1440,900],[390,844]])for(const reduced of[false,true]){
   const context=await browser.newContext({viewport:{width,height},hasTouch:width<900,reducedMotion:reduced?'reduce':'no-preference'}),page=await context.newPage();page.on('pageerror',error=>errors.push(String(error)));
   if(origin==='http://localhost:8176')await page.route('**/*',route=>{
    const url=new URL(route.request().url()),file=url.pathname.slice(1);if(url.origin!==origin||!/^(prototype\/[a-z\d_.\/-]+\.(mjs|html|css|json|svg)|assets\/[a-z\d_.\/-]+\.(png|webp|wav|svg))$/i.test(file))return route.abort();
    return route.fulfill({path:file,contentType:({'.mjs':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.wav':'audio/wav','.svg':'image/svg+xml'})[path.extname(file)]});
   });
   await page.addInitScript(({key,raw,pk,profile,reduced})=>{
    if(localStorage.getItem(key)===null)localStorage.setItem(key,raw);if(localStorage.getItem(pk)===null)localStorage.setItem(pk,JSON.stringify(profile));localStorage.setItem('as-volume','0');localStorage.setItem('as-reduced-fx',reduced?'1':'0');
    const observer=new MutationObserver(()=>{const field=document.querySelector('.field');if(field&&!field.inert){observer.disconnect();document.querySelector('#pause').click()}});observer.observe(document,{subtree:true,attributes:true,childList:true});
   },{key,raw,pk:PROFILE_KEY,profile,reduced});
   const entry=origin+(shared?'/Aliens-Survivor-Expeditions.html':offline?'/offline/Aliens-Survivor-Expeditions.html':'/prototype/expedition.html')+'?monde=hadley';
   const read=async()=>{const s=decodeWorld(await page.evaluate(key=>localStorage.getItem(key),key),hadley);assert.ok(s);return s};
   async function pause(){if(!await page.locator('#field-pause').evaluate(el=>el.open))await page.locator('#pause').evaluate(el=>el.click());await page.locator('#save').evaluate(el=>el.click());return read()}
   async function squad(){await page.evaluate(()=>{document.querySelector('#resume').click();document.querySelector('#squad').click()});await page.locator('#squad-panel[open]').waitFor()}
   async function aid(){await page.locator('#recovery-open').click();await page.locator('#stretcher-open').click()}
   async function capture(label){await page.evaluate(()=>document.querySelector('#field-pause').close());await page.waitForTimeout(100);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.screenshot({path:path.join(out,'team-transition-'+label+'-'+width+'-'+(reduced?'reduced':'standard')+'.png')})}
   await page.goto(entry,{waitUntil:'domcontentloaded'});await page.locator('.field:not([inert])').waitFor();await pause();
   await page.locator('#resume').evaluate(el=>el.click());await page.keyboard.down('ArrowLeft');await page.waitForTimeout(100);await page.keyboard.up('ArrowLeft');const running=await pause();assert.ok(running.squad.members.some(m=>m.moving));
   await squad();await page.locator('[data-order="cover"]').click();await page.locator('#squad-close').click();await page.waitForTimeout(160);const covered=await pause();assert.equal(covered.squad.order,'cover');await capture('cover');
   await squad();await page.locator('[data-order="follow"]').click();await aid();await page.locator('[data-stretcher="start"][data-patient="sacha"]').click();const approaching=await read();assert.equal(approaching.stretcher.carriers.length,2);const carriers=[...approaching.stretcher.carriers];
   await page.locator('#squad-close').click();await page.waitForFunction(()=>document.querySelector('#stretcher-status').dataset.phase==='carry',null,{timeout:15000});const carrying=await pause();
   for(const id of carriers)assert.deepEqual(carrying.squad.ammo.clips[id],approaching.squad.ammo.clips[id]);await capture('carry');
   await page.reload({waitUntil:'domcontentloaded'});await page.locator('.field:not([inert])').waitFor();const loaded=await pause();assert.deepEqual(loaded.stretcher.carriers,carriers);assert.deepEqual(loaded.squad.ammo.clips,carrying.squad.ammo.clips);await capture('restored-carry');
   await squad();await aid();await page.locator('[data-stretcher="cancel"]').click();const pendingCancel=await read();assert.equal(pendingCancel.stretcher.phase,'lower-cancel');for(const id of carriers)assert.deepEqual(pendingCancel.squad.ammo.clips[id],loaded.squad.ammo.clips[id]);
   await page.locator('#squad-close').click();await page.waitForFunction(()=>document.querySelector('#stretcher-status').dataset.phase==='idle',null,{timeout:10000});const cancelled=await pause();
   for(const id of carriers)assert.ok(cancelled.squad.ammo.clips[id].reload>0,'carrier interrupted reload must still be active');
   await page.locator('#resume').evaluate(el=>el.click());
   // Wait for real simulation advancement on shared hardware. Saving through
   // the UI observes the clock without pausing or exposing private game state.
   await page.waitForFunction(({key,time,clips,carriers})=>{document.querySelector('#save').click();const saved=JSON.parse(localStorage.getItem(key));return saved.time>time&&carriers.every(id=>saved.squad.ammo.clips[id].reload<clips[id].reload)},{key,time:cancelled.time,clips:cancelled.squad.ammo.clips,carriers},{timeout:10000,polling:100});
   const returning=await pause();assert.ok(returning.time>cancelled.time);for(const id of carriers)assert.ok(returning.squad.ammo.clips[id].reload<cancelled.squad.ammo.clips[id].reload);await capture('return');
   // Add a prepared legitimate contact to the saved scene, then let the real
   // engine complete the paused magazines and fire. No damage API is stubbed.
   const target=returning.enemies.find(e=>e.zone===returning.zone),zone=getZone(hadley,returning.zone);
   const offset=[[6,0],[-6,0],[0,6],[0,-6]].find(([x,y])=>clearSight(zone,returning.player,{x:returning.player.x+x,y:returning.player.y+y}));assert.ok(offset);
   Object.assign(target,{hp:10000,x:returning.player.x+offset[0],y:returning.player.y+offset[1]});const prepared=encodeWorld(returning);assert.ok(decodeWorld(prepared,hadley));await page.evaluate(({key,raw})=>localStorage.setItem(key,raw),{key,raw:prepared});
   await page.reload({waitUntil:'domcontentloaded'});await page.locator('.field:not([inert])').waitFor();await pause();await page.locator('#resume').evaluate(el=>el.click());
   await page.waitForFunction(({key,time})=>{document.querySelector('#save').click();return JSON.parse(localStorage.getItem(key)).time>=time+2.5},{key,time:returning.time},{timeout:20000,polling:100});const fired=await pause();
   for(const id of carriers){const member=fired.squad.members.find(m=>m.id===id);assert.ok(member.shotAt>returning.time);assert.equal(fired.squad.ammo.clips[id].spares,2);assert.ok(fired.squad.ammo.clips[id].left<capacity(member))}assert.ok(fired.enemies.find(e=>e===target)?.hp<10000||fired.enemies.some(e=>e.zone===fired.zone&&e.hp>0&&e.hp<10000));await capture('fire');
   // Restart from a valid prepared save for the new logical handover actions.
   await page.evaluate(({key,raw})=>localStorage.setItem(key,raw),{key,raw});await page.reload({waitUntil:'domcontentloaded'});await page.locator('.field:not([inert])').waitFor();await pause();
   await squad();await aid();await page.locator('[data-stretcher="start"][data-patient="sacha"]').click();await page.locator('#squad-close').click();
   await page.waitForFunction(()=>document.querySelector('#stretcher-status').dataset.phase==='stabilize',null,{timeout:15000});await pause();await capture('crouch');await page.locator('#resume').evaluate(el=>el.click());
   await page.waitForFunction(()=>document.querySelector('#stretcher-status').dataset.phase==='carry',null,{timeout:15000});const original=await pause(),originalCrew=[...original.stretcher.carriers];
   await squad();await aid();await page.locator('[data-stretcher="manual"]').click();const pendingManual=await read();assert.equal(pendingManual.stretcher.phase,'lower-manual');assert.deepEqual(pendingManual.stretcher.carriers,originalCrew);
   await page.reload({waitUntil:'domcontentloaded'});await page.locator('.field:not([inert])').waitFor();const restoredLower=await pause();assert.equal(restoredLower.stretcher.phase,'lower-manual');assert.deepEqual(restoredLower.stretcher.carriers,originalCrew);await capture('restored-lower');
   await page.locator('#resume').evaluate(el=>el.click());await page.waitForFunction(()=>document.querySelector('#stretcher-status').dataset.phase==='carry',null,{timeout:15000});const manual=await pause();assert.deepEqual(manual.stretcher.carriers,[]);assert.equal(manual.stretcher.patient,'sacha');await capture('manual');
   await squad();await aid();await page.locator('[data-stretcher="crew"]').click();await page.locator('#squad-close').click();await page.waitForFunction(()=>document.querySelector('#stretcher-status').dataset.phase==='carry',null,{timeout:15000});const pair=await pause(),previous=[...pair.stretcher.carriers];assert.equal(previous.length,2);
   await squad();await aid();await page.locator('[data-stretcher="crew"]').click();const pendingCrew=await read();assert.equal(pendingCrew.stretcher.phase,'lower-crew');assert.deepEqual(pendingCrew.stretcher.carriers,previous);await capture('change-carriers');
   await page.locator('#squad-close').click();await page.waitForFunction(()=>document.querySelector('#stretcher-status').dataset.phase==='carry',null,{timeout:15000});const changed=await pause();assert.equal(changed.stretcher.carriers.length,2);assert.ok(changed.stretcher.carriers.every(id=>!previous.includes(id)));assert.equal(changed.stretcher.patient,'sacha');
   await squad();await aid();await page.locator('[data-stretcher="cancel"]').click();await page.locator('#squad-close').click();await page.waitForFunction(()=>document.querySelector('#stretcher-status').dataset.phase==='idle',null,{timeout:15000});const final=await pause();assert.equal(final.stretcher.care,0);assert.equal(final.stretcher.patient,'');assert.equal(final.medevac.carrier,'');
   reports.push({width,height,reduced,roles:fired.squad.members.map(m=>m.role),carriers,running:true,coverOrder:true,actualPickupAndCancel:true,pausedClipsPreserved:true,carrierSaveRestore:true,returnResumesRealTimer:true,manualRelay:true,loweringSaveRestore:true,callingTwoPorters:true,replacedPair:{before:previous,after:changed.stretcher.carriers},singlePatient:true,resumedShots:carriers.map(id=>({id,shotAt:fired.squad.members.find(m=>m.id===id).shotAt,clip:fired.squad.ammo.clips[id]})),coldLoadPolicy:'Logical lowering phase and elapsed time restored; transient cosmetic handoff blend is not serialized.',offline,shared});await context.close();
  }
  assert.deepEqual(errors,[]);fs.writeFileSync(path.join(out,'stretcher-ui.json'),JSON.stringify({browser:browser.version(),reports,errors},null,2)+'\n');console.log('PASS real pickup/lower/manual/change/cancel, saves and resumed ammunition, 4 UI contexts');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1;});
