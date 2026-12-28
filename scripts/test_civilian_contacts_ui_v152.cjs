// Real core, renderer and application controls. Synthetic initial placements are explicit.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const folder=process.argv[2],base=process.argv[3]||'9bcba397415d75e2ccde1c323c6afd2af1393356';assert.ok(folder);fs.mkdirSync(folder,{recursive:true});
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'}),errors=[],reports=[];
try{for(const phase of ['before','after']){
 const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'}),page=await context.newPage(),modules=new Map();
 page.on('pageerror',e=>errors.push(String(e)));
 await page.addInitScript(()=>{localStorage.setItem('as-volume','0');localStorage.setItem('as-reduced-fx','0');window.images=[];window.Image=class extends Image{constructor(...a){super(...a);window.images.push(this)}}});
 await page.route('**/*',r=>{const u=new URL(r.request().url()),file=u.pathname.slice(1);if(u.origin!=='http://localhost:8176'||!/^prototype\/[a-z\d_.\/-]+\.(mjs|html|css|json|svg)$|^assets\/[a-z\d_.\/-]+\.(png|webp|wav|svg)$/i.test(file))return r.abort();
 const contentType=({'.mjs':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.wav':'audio/wav','.svg':'image/svg+xml'})[path.extname(file)];
 if(phase==='before'&&file.startsWith('prototype/')){if(!modules.has(file))modules.set(file,execFileSync('git',['show',base+':'+file]));return r.fulfill({contentType,body:modules.get(file)})}return r.fulfill({contentType,path:file})});
 await page.goto('http://localhost:8176/prototype/galerie-marine.html');
 for(const costume of ['nostromo_dallas','nostromo_brett','nostromo_parker','nostromo_lambert']){
 const result=await page.evaluate(async({phase,costume})=>{
  const core=await import('/prototype/core.mjs'),{loadMarineSprites,drawMarine}=await import('/prototype/marine.mjs'),art=await import('/prototype/hangar-art.mjs'),{civilianAction}=await import('/prototype/civilian-actions.mjs');
  document.querySelector('#proof')?.remove();const canvas=document.createElement('canvas');canvas.id='proof';canvas.width=1200;canvas.height=640;document.body.prepend(canvas);for(const node of document.body.children)if(node!==canvas)node.style.display='none';document.body.style='margin:0;background:#111b23';const g=canvas.getContext('2d');
  const sprites=loadMarineSprites(),props=art.loadHangarSprites(),runs=[];
  for(const kind of ['door','panel','pickup']){const run=core.create(1979,'weapon_nostromo_incinerator','mission_survival_f79','marine'),door=core.sceneOf(run).doors[0],target=kind==='door'?core.doorCenter(door):kind==='panel'?run.terminal:run.cacheTerminals[0];run.costumeId=costume;run.nextSpawn=1e9;run.p.cooldown=1e8;run.p.x=target.x+35;run.p.y=target.y;
   if(kind==='door')core.toggleDoor(run,door.id);else if(kind==='pickup')core.interactCache(run);else core.step(run,{interact:true});
   if(phase==='after'){for(let i=0;i<80&&(!run.civilianContact||run.civilianContact.age<18);i++)core.step(run)}else run.tick+=18;
   runs.push({run,kind,target,door});
  }
  const draw=()=>{g.fillStyle='#111b23';g.fillRect(0,0,1200,640);g.font='16px monospace';g.fillStyle='#d2e7e5';g.fillText(phase+' / '+costume+' / native 1× + zoom 4×',16,25);
   runs.forEach(({run,kind,target,door},index)=>{const x=index*400;g.save();g.beginPath();g.rect(x,40,399,600);g.clip();g.strokeStyle='#516870';g.strokeRect(x,40,399,600);g.fillStyle='#d2e7e5';g.fillText(kind+' · 1×',x+16,64);g.fillText('4×',x+16,285);
    for(const [scale,y]of [[1,165],[4,470]]){g.save();g.beginPath();g.rect(x,scale===1?80:300,399,scale===1?170:340);g.clip();g.translate(x+200,y);g.scale(scale,scale);g.translate(-target.x,-target.y);if(kind==='door')art.drawBulkhead(g,door,run.doors[door.id],props);else if(kind==='panel')art.drawRelay(g,run.terminal,props);else art.drawArchive(g,run.cacheTerminals[0],props);drawMarine(g,run,sprites);g.restore()}g.restore()});
  };
  draw();await Promise.all(window.images.map(im=>im.decode().catch(()=>{})));draw();await Promise.all(window.images.map(im=>im.decode().catch(()=>{})));draw();
  return runs.map(({run,kind})=>({kind,p:{x:run.p.x,y:run.p.y},contact:run.civilianContact??null,action:civilianAction(run),claimed:run.cacheTerminals[0].claimed,activated:run.terminal.activated}));
 },{phase,costume});
 if(phase==='after')for(const r of result){assert.equal(r.contact.phase,'contact');assert.equal(r.contact.committed,true);assert.equal(r.action.contact,true)}
 await page.locator('#proof').screenshot({path:path.join(folder,`native-zoom-${phase}-${costume}.png`)});reports.push({phase,costume,result});
 }
 await context.close();
}
for(const width of [1440,390]){
 const context=await browser.newContext({viewport:{width,height:width===390?844:900},hasTouch:width===390,reducedMotion:'reduce'}),page=await context.newPage();page.on('pageerror',e=>errors.push(String(e)));
 await page.addInitScript(()=>{localStorage.setItem('as-volume','0');localStorage.setItem('as-reduced-fx','0');window.images=[];window.Image=class extends Image{constructor(...a){super(...a);window.images.push(this)}}});
 await page.route('**/*',r=>{const file=new URL(r.request().url()).pathname.slice(1);if(!/^prototype\/[a-z\d_.\/-]+\.(mjs|html|css|json|svg)$|^assets\/[a-z\d_.\/-]+\.(png|webp|wav|svg)$/i.test(file))return r.abort();const contentType=({'.mjs':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.wav':'audio/wav','.svg':'image/svg+xml'})[path.extname(file)];return r.fulfill({contentType,path:file})});
 await page.goto('http://localhost:8176/prototype/galerie-marine.html');
 const setup=await page.evaluate(async()=>{const {create}=await import('/prototype/core.mjs'),{serializeRun,SAVE_KEY}=await import('/prototype/save.mjs'),{newProfile,PROFILE_KEY}=await import('/prototype/meta.mjs'),{newProgression}=await import('/prototype/progression.mjs');const profile=newProfile();profile.progression=newProgression(true);localStorage.setItem(PROFILE_KEY,JSON.stringify(profile));localStorage.setItem('as-nostromo-costume','nostromo_lambert');const r=create(1979,'weapon_nostromo_incinerator','mission_survival_f79','marine'),c=r.cacheTerminals[0];r.p.x=c.x+35;r.p.y=c.y;r.terminal.activated=true;r.p.cooldown=1e8;r.nextSpawn=1e9;r.paused=true;localStorage.setItem(SAVE_KEY,serializeRun(r));return {key:SAVE_KEY,id:c.id,x:r.p.x,y:r.p.y}});
 await page.goto('http://localhost:8176/prototype/index.html?contrat=mission_survival_f79&reprendre=1');await page.waitForFunction(()=>document.querySelector('#save-status')?.textContent.includes('restaurée'));await page.locator('#resume').click();
 if(width===390)await page.locator('#interact').click();else await page.keyboard.press('e');
 await page.waitForFunction(()=>window.images.some(im=>im.src.includes('/v152/contacts/')&&im.naturalWidth));await page.keyboard.press('p');await page.locator('#save').click();
 const snapshot=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).run,setup.key);assert.ok(snapshot.civilianContact);assert.equal(snapshot.civilianContact.phase,'contact');assert.ok(Math.hypot(snapshot.p.x-setup.x,snapshot.p.y-setup.y)>1);assert.equal(snapshot.paused,true);
 await page.screenshot({path:path.join(folder,`application-contact-${width}.png`)});const frozenTick=snapshot.tick;await page.waitForTimeout(120);await page.locator('#save').click();assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).run.tick,setup.key),frozenTick);
 await page.locator('#load').click();await page.waitForFunction(()=>document.querySelector('#save-status')?.textContent==='Partie restaurée.');await page.locator('#resume').click();await page.waitForTimeout(950);await page.keyboard.press('p');await page.locator('#save').click();
 const done=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).run,setup.key);assert.equal(done.civilianContact,null);assert.equal(done.cacheTerminals.find(c=>c.id===setup.id).claimed,true);assert.equal(done.p.xp,6);
 await page.screenshot({path:path.join(folder,`application-restored-${width}.png`)});reports.push({width,ui:'keyboard E or touch Interagir; Pause; Save; Load; Resume',snapshot:{tick:snapshot.tick,phase:snapshot.civilianContact.phase,age:snapshot.civilianContact.age,committed:snapshot.civilianContact.committed},done:{tick:done.tick,claimed:true,xp:done.p.xp}});await context.close();
}
assert.deepEqual(errors,[]);fs.writeFileSync(path.join(folder,'ui.json'),JSON.stringify({base,browser:browser.version(),reports,errors,limits:'Initial placement and quiet spawn window are explicit fixtures. Actual core movement, render and index controls are used. Viewport touch does not certify physical mobile hardware.'},null,2)+'\n');console.log('PASS native/zoom before/after 4 costumes × 3 objects; desktop E and mobile Interagir, pause/save/load/resume without duplication.');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
