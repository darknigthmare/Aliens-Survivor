// node scripts/test_team_reload_ui_v149.cjs <output> [origin] [chromium] [--offline]
// Current expedition, real six-member reloads, menu pause/resume, save and mode switch.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const out=process.argv[2],origin=process.argv[3]||'http://localhost:8176',offline=process.argv.includes('--offline');assert.ok(out);
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const local=name=>import(path.resolve('prototype',name+'.mjs'));
 const {beginWorld,interact,encodeWorld,decodeWorld}=await local('world-engine'),{hadley}=await local('world-hadley');
 const {mobilize}=await local('world-specialists'),{commandSquad}=await local('world-squad'),{toggleAmmo,magazine,reloadTime}=await local('world-ammo');
 const {newProfile,PROFILE_KEY}=await local('meta'),{newProgression}=await local('progression');
 const profile=newProfile();profile.progression=newProgression(true);
 const fixture=beginWorld(hadley);for(let i=0;i<3;i++)interact(hadley,fixture);mobilize(hadley,fixture);toggleAmmo(fixture);commandSquad(hadley,fixture,'hold');
 fixture.time=100;fixture.tick=6000;fixture.enemies.forEach(enemy=>enemy.hp=0);
 const positions=[[992,450],[996,450],[1000,450],[992,454],[996,454],[1000,454]];
 fixture.squad.members.forEach((member,index)=>{[member.x,member.y]=positions[index];member.shotAt=-100;member.heading=index*Math.PI/4;const clip=magazine(fixture,member);clip.left=0;clip.spares=3;clip.reload=reloadTime(member)});
 const raw=encodeWorld(fixture),key='aliens-survivor-expedition-1-hadley';assert.ok(decodeWorld(raw,hadley));
 const browser=await chromium.launch({executablePath:process.argv[4]||'/usr/bin/chromium'}),reports=[],errors=[];
 try{
  for(const [width,height]of [[1440,900],[390,844]])for(const reduced of [false,true]){
   const context=await browser.newContext({viewport:{width,height},hasTouch:width<900,reducedMotion:reduced?'reduce':'no-preference'}),page=await context.newPage();
   page.on('pageerror',error=>errors.push(String(error)));
   if(origin==='http://localhost:8176')await page.route('**/*',route=>{
    const url=new URL(route.request().url()),file=url.pathname.slice(1);
    if(url.origin!==origin||!/^(prototype\/[a-z\d_.\/-]+\.(mjs|html|css|json|svg)|assets\/[a-z\d_.\/-]+\.(png|webp|wav|svg))$/i.test(file))return route.abort();
    return route.fulfill({path:file,contentType:({'.mjs':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.wav':'audio/wav','.svg':'image/svg+xml'})[path.extname(file)]});
   });
   await page.addInitScript(({key,raw,pk,profile,reduced})=>{
    if(localStorage.getItem(key)===null)localStorage.setItem(key,raw);if(localStorage.getItem(pk)===null)localStorage.setItem(pk,JSON.stringify(profile));localStorage.setItem('as-volume','0');localStorage.setItem('as-reduced-fx',reduced?'1':'0');
    // Click the real pause control as soon as boot removes inert. Asset and
    // module loading may otherwise consume the entire 1.8 s fixture on CI.
    const observer=new MutationObserver(()=>{const field=document.querySelector('.field'),button=document.querySelector('#pause');if(field&&!field.inert&&button){observer.disconnect();button.click()}});
    observer.observe(document,{subtree:true,attributes:true,childList:true});
   },{key,raw,pk:PROFILE_KEY,profile,reduced});
   const entry=origin+(offline?'/offline/Aliens-Survivor-Expeditions.html':'/prototype/expedition.html')+'?monde=hadley';
   const read=async()=>{const state=decodeWorld(await page.evaluate(key=>localStorage.getItem(key),key),hadley);assert.ok(state);return state};
   async function pauseAndSave(){if(!await page.locator('#field-pause').evaluate(dialog=>dialog.open))await page.locator('#pause').evaluate(button=>button.click());await page.locator('#field-pause[open]').waitFor();await page.locator('#save').evaluate(button=>button.click());return read()}
   await page.goto(entry,{waitUntil:'domcontentloaded'});await page.locator('.field:not([inert])').waitFor();
   const started=await pauseAndSave();assert.equal(started.squad.members.length,6);
   for(const member of started.squad.members){const clip=magazine(started,member);assert.ok(clip.reload>0&&clip.reload<=reloadTime(member));assert.equal(clip.spares,3)}
   await page.waitForTimeout(160);await page.locator('#save').evaluate(button=>button.click());assert.equal(encodeWorld(await read()),encodeWorld(started));
   await page.locator('#resume').evaluate(button=>button.click());await page.waitForTimeout(100);
   const resumed=await pauseAndSave();for(const member of resumed.squad.members)assert.ok(magazine(resumed,member).reload<magazine(started,member).reload);
   await page.reload({waitUntil:'domcontentloaded'});await page.locator('.field:not([inert])').waitFor();const restored=await pauseAndSave();
   for(const member of restored.squad.members){assert.equal(member.role,fixture.squad.members.find(x=>x.id===member.id).role);const left=magazine(restored,member).reload;assert.ok(left>0&&left<=magazine(resumed,member).reload+1e-8)}
   await page.evaluate(()=>document.querySelector('#field-pause').close());await page.waitForTimeout(80);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await page.screenshot({path:path.join(out,'team-reload-world-'+width+'-'+(reduced?'reduced':'standard')+'.png')});
   // Same event turn: resume and open the ordinary squad panel before the next simulation tick.
   await page.evaluate(()=>{document.querySelector('#resume').click();document.querySelector('#squad').click()});
   await page.locator('#squad-panel[open]').waitFor();assert.equal(await page.locator('.ammo-readout').count(),6);
   await page.locator('#ammo-toggle').scrollIntoViewIfNeeded();
   await page.screenshot({path:path.join(out,'team-reload-orders-'+width+'-'+(reduced?'reduced':'standard')+'.png')});
   await page.locator('#ammo-toggle').click();const classic=await read();assert.equal(classic.squad.ammo.active,false);
   assert.deepEqual(classic.squad.ammo.clips,restored.squad.ammo.clips);
   await page.locator('#ammo-toggle').click();const limited=await read();assert.equal(limited.squad.ammo.active,true);assert.deepEqual(limited.squad.ammo.clips,restored.squad.ammo.clips);
   reports.push({width,height,reduced,roles:limited.squad.members.map(member=>member.role),initial:started.squad.ammo.clips,resumed:resumed.squad.ammo.clips,restored:restored.squad.ammo.clips,pauseStable:true,saveRestoration:true,classicRoundTrip:true,offline});
   await context.close();
  }
  assert.deepEqual(errors,[]);fs.writeFileSync(path.join(out,'team-reload-ui.json'),JSON.stringify({browser:browser.version(),reports,errors},null,2)+'\n');
  console.log('PASS 6 real roles, pause/resume/save, classic round trip, 2 viewports x 2 effects modes');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1;});
