// Serve the repository or dist on the supplied origin. No special worktree is required.
// node scripts/test_world_v132.cjs http://127.0.0.1:8765 /usr/bin/chromium [screenshot-prefix]
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const fs=require('node:fs');
const {createHash}=require('node:crypto');
(async()=>{
 const root=path.resolve(__dirname,'..'),origin=(process.argv[2]||'http://127.0.0.1:8765').replace(/\/$/,''),screenshots=process.argv[4]||'/tmp/world-radar-v132';
 const files=['prototype/core.mjs','prototype/world-engine.mjs','prototype/world-horde.mjs','prototype/world-tracker.mjs','prototype/world-contacts.mjs','prototype/world-view.mjs','prototype/progression.mjs','prototype/meta.mjs'];
 const sourceHashes=Object.fromEntries(files.map(file=>[file,createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex')]));
 const {beginWorld,encodeWorld,decodeWorld}=await import(pathToFileURL(root+'/prototype/world-engine.mjs'));
 const {hadleyHorde}=await import(pathToFileURL(root+'/prototype/world-horde.mjs'));
 const {newProfile,validProfile,PROFILE_KEY}=await import('../prototype/meta.mjs');
 const {recordProgress,worldAccess}=await import('../prototype/progression.mjs');
 const profile=newProfile();
 recordProgress(profile,{missionId:'mission_survival',difficulty:'recruit',state:'won',tick:1800*60});
 assert.ok(validProfile(profile)&&worldAccess(profile,hadleyHorde.id).allowed);
 assert.deepEqual(profile.progression.grants,[]);
 const s=beginWorld(hadleyHorde);s.enemies.forEach(e=>e.hp=0);
 s.time=s.horde.elapsed=7201;s.tick=432060;
 s.horde.nextSpawn=s.horde.nextElite=s.horde.cooldown=100000;
 // Leave time for the screenshot and save before the contact reaches the Marine.
 // At 5 m it can cross behind the forward-facing scan in only 1.5 s.
 s.horde.enemies=[{id:1,kind:'warrior',zone:s.zone,x:s.player.x+18,y:s.player.y,hp:30,heading:Math.PI,moving:true,elite:false}];
 s.horde.nextId=2;
 const raw=encodeWorld(s),key='aliens-survivor-expedition-1-hadley-horde';
 assert.ok(decodeWorld(raw,hadleyHorde),'Invalid long-running radar fixture');
 const browser=await chromium.launch({executablePath:process.argv[3]||undefined,headless:true}),rows=[];
 try{
  for(const [width,height]of [[1440,900],[390,844],[844,390]]){
   const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'}),page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))errors.push(r.status()+' '+r.url());});
   await page.addInitScript(({key,raw,profileKey,profile})=>{
     if(localStorage.getItem(key)===null)localStorage.setItem(key,raw);
     if(localStorage.getItem(profileKey)===null)localStorage.setItem(profileKey,JSON.stringify(profile));
   },{key,raw,profileKey:PROFILE_KEY,profile});
   await page.goto(origin+'/prototype/expedition.html?monde=hadley-horde');
   await page.locator('#tracker').click();
   await page.waitForFunction(()=>document.querySelector('#tracker-readout').textContent.startsWith('Écho ·'));
   const readout=await page.locator('#tracker-readout').textContent();
   assert.match(readout,/m · droit devant/);
   assert.equal(await page.locator('#radar').getAttribute('aria-label'),'Écran du détecteur de mouvements M314');
   await page.screenshot({path:`${screenshots}-${width}x${height}.png`});
   await page.locator('#pause').click();await page.locator('#save').click();
   const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
   assert.ok(saved.horde.elapsed>7201);assert.equal(saved.trackerOn,true);
   assert.ok(saved.horde.enemies[0].x>saved.player.x,'Radar fixture must still be ahead on reload');
   await page.reload();
   await page.waitForFunction(()=>document.querySelector('#tracker-readout').textContent.startsWith('Écho ·'));
   const restoredEcho=await page.locator('#tracker-readout').textContent();
   assert.match(restoredEcho,/m · droit devant/);
   assert.equal(await page.locator('#pause-title').textContent(),'En pause');
   await page.locator('#pause').click();await page.locator('#save').click();
   const restored=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
   assert.ok(restored.tick>saved.tick);assert.ok(restored.horde.elapsed>saved.horde.elapsed);
   assert.equal(restored.result,'playing');assert.equal(restored.horde.hold,0);
   assert.equal(restored.horde.receipt,null);
   assert.deepEqual(errors,[]);
   rows.push({viewport:[width,height],movingHordeEcho:readout,restoredEcho,elapsedBefore:saved.horde.elapsed,elapsedAfter:restored.horde.elapsed,tickBefore:saved.tick,tickAfter:restored.tick,reload:'PASS',errors});
   await context.close();
  }
  console.log(JSON.stringify({version:'1.34',regressionSince:'1.32',browser:browser.version(),generatedAt:new Date().toISOString(),origin,sourceHashes,fixture:'Profile v4 seeded with a synthetic F86 victory. Save starts at 7201 seconds with one moving horde contact, static contacts disabled and automatic rifle/spawn timers delayed. Existing game UI with no runtime instrumentation.',limits:['Does not simulate two continuous hours','No human calibration or difficulty result','Does not test core-contract combat or standalone HTML'],rows},null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
