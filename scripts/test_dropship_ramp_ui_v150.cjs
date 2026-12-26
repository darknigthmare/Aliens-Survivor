// node scripts/test_dropship_ramp_ui_v150.cjs <output> [origin] [--offline]
// Seeded valid starts; every subsequent transfer uses actual E/V/F and menus.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const out=process.argv[2],origin=process.argv[3]||'http://localhost:8176',offline=process.argv.includes('--offline');assert.ok(out);
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const local=n=>import(path.resolve('prototype',n+'.mjs'));
 const {hadley}=await local('world-hadley'),{beginWorld,stepWorld,encodeWorld,decodeWorld}=await local('world-engine');
 const {dropshipRampFoot}=await local('world-dropship-ramp'),{stretcherAction}=await local('world-stretcher');
 const {carryFreight,useFreight}=await local('world-freight'),{newProfile,PROFILE_KEY}=await local('meta');
 const key='aliens-survivor-expedition-1-hadley',profile=newProfile();
 function fixture(kind){
  const s=beginWorld(hadley),v=s.vehicles.find(v=>v.kind==='dropship'),foot=dropshipRampFoot(v);Object.assign(s.player,foot);
  if(kind==='medical'){
   Object.assign(s.stretcher.sacha,foot);stretcherAction(hadley,s,'start','sacha');
   for(let i=0;i<300&&s.stretcher.phase!=='carry';i++)stepWorld(hadley,s,{},1/60);
   assert.equal(s.stretcher.phase,'carry');
  }
  if(kind==='freight'||kind==='loaded'){
   const loader=s.vehicles.find(v=>v.kind==='loader');loader.x=v.x-15;loader.y=v.y;loader.heading=0;
   s.seat=s.vehicles.indexOf(loader);s.player.x=loader.x;s.player.y=loader.y;
   const crate=s.freight.crates[0];crate.state='held';carryFreight(loader,crate);
   if(kind==='loaded'){assert.match(useFreight(hadley,s),/embarquée/);s.seat=s.vehicles.indexOf(v);Object.assign(s.player,{x:v.x,y:v.y})}
  }
  if(kind==='blocked'){
   const loader=s.vehicles.find(v=>v.kind==='loader');loader.x=v.x-9;loader.y=v.y;
  }
  assert.ok(decodeWorld(encodeWorld(s),hadley),kind+' must be a valid saved start');return s;
 }
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'}),reports=[];
 try{
  for(const [width,height] of [[1440,900],[390,844]])for(const kind of ['foot','medical','freight','loaded','blocked']){
   const seeded=fixture(kind),context=await browser.newContext({viewport:{width,height},hasTouch:width<900,isMobile:width<900,deviceScaleFactor:width<900?2:1}),page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(String(e)));
   if(!offline)await page.route('**/*',r=>{
    const u=new URL(r.request().url()),file=u.pathname.slice(1);
    if(u.origin!==origin||!/^prototype\/[a-z\d_.\/-]+\.(mjs|html|css|json|svg)$|^assets\/[a-z\d_.\/-]+\.(png|webp|wav|svg)$/i.test(file))return r.abort();
    return r.fulfill({path:file,contentType:({'.mjs':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.wav':'audio/wav','.svg':'image/svg+xml'})[path.extname(file)]});
   });
   await page.addInitScript(({key,raw,profileKey,profile})=>{
    if(!localStorage.getItem('ramp150-start')){localStorage.setItem(key,raw);localStorage.setItem(profileKey,JSON.stringify(profile));localStorage.setItem('ramp150-start','1');localStorage.setItem('as-volume','0');localStorage.setItem('as-reduced-fx','0')}
   },{key,raw:encodeWorld(seeded),profileKey:PROFILE_KEY,profile});
   const entry=offline?'/Aliens-Survivor-Expeditions.html':'/prototype/expedition.html';
   await page.goto(origin+entry+'?monde=hadley',{waitUntil:'networkidle'});
   const moduleName=offline?'survivor/world-dropship-ramp.mjs':'/prototype/world-dropship-ramp.mjs';
   const read=()=>page.evaluate(async name=>(await import(name)).dropshipRampMetrics(),moduleName);
   const wait=async phase=>{const deadline=Date.now()+10000;let state;while(Date.now()<deadline){state=await read();if(state.lastDraw?.phase===phase)return state;await page.waitForTimeout(35)}throw Error('Missing ramp phase '+phase+': '+JSON.stringify(state))};
   const action=name=>width<900?page.locator('[data-act="'+name+'"]').click():page.keyboard.press(({interact:'e',board:'v',fly:'f'})[name]);
   const pause=async()=>{await page.keyboard.press('Escape');await page.locator('#field-pause').waitFor({state:'visible'});await page.waitForTimeout(70)};
   const resume=()=>page.locator('#resume').click();
   const save=async()=>{await page.locator('#save').click();const raw=await page.evaluate(key=>localStorage.getItem(key),key),state=decodeWorld(raw,hadley);assert.ok(state);return state};
   const capture=async name=>{
    await page.screenshot({path:path.join(out,name+'-'+width+'.png')});
    const data=await page.locator('#screen').evaluate(c=>c.toDataURL());
    fs.writeFileSync(path.join(out,name+'-canvas-'+width+'.png'),Buffer.from(data.split(',')[1],'base64'));
   };
   const stable=async()=>{const pixels=await page.locator('#screen').evaluate(c=>c.toDataURL()),metrics=await read();await page.waitForTimeout(150);assert.equal(await page.locator('#screen').evaluate(c=>c.toDataURL()),pixels);assert.deepEqual(await read(),metrics);return metrics};
   await wait(kind==='loaded'?'open':'closed');const checks=[];
   if(kind==='foot'){
    await action('interact');await wait('open');await capture('ramp-open');
    await action('board');await page.waitForTimeout(1050);await pause();await stable();
    let s=await save();assert.equal(s.vehicles[s.seat].kind,'dropship');assert.equal(s.vehicles[s.seat].rampOpen,true);
    await capture('ramp-boarding');await resume();
    await action('fly');await wait('closed');await pause();s=await save();assert.equal(s.vehicles[s.seat].airborne,true);assert.equal(s.vehicles[s.seat].rampOpen,false);
    await page.reload({waitUntil:'networkidle'});await wait('closed');checks.push('E deploys, V boards through ramp, pause exact, F interrupts/closes, airborne save restores');
   }else if(kind==='medical'){
    await action('interact');await wait('open');await page.waitForTimeout(1750);await pause();await stable();
    let s=await save();assert.equal(s.stretcher.phase,'aboard');assert.equal(s.medevac.carrier,'dropship');assert.equal(s.stretcher.patient,'sacha');
    await capture('ramp-stretcher');await resume();
    await action('interact');await page.waitForTimeout(700);await pause();s=await save();assert.equal(s.seat,-1);assert.equal(s.medevac.carrier,'');assert.equal(s.stretcher.phase,'carry');assert.equal(s.stretcher.patient,'sacha');
    await page.reload({waitUntil:'networkidle'});await wait('open');checks.push('E loads and unloads one litter/patient, pause exact, interruption returns manual portage, open-state save restores');
   }else if(kind==='freight'){
    await action('interact');await wait('open');await page.waitForTimeout(1250);await pause();await stable();
    let s=await save();assert.equal(s.freight.crates[0].state,'dropship');assert.equal(s.freight.crates.filter(c=>c.id==='A').length,1);
    await capture('ramp-freight-in');await resume();
    await action('interact');await page.waitForTimeout(1450);await pause();await stable();s=await save();assert.equal(s.freight.crates[0].state,'held');assert.equal(s.freight.crates.filter(c=>c.id==='A').length,1);
    await capture('ramp-freight-out');
    await page.reload({waitUntil:'networkidle'});await wait('open');checks.push('E loads/unloads one crate, no duplicate ownership, pause exact, held load restores without replay');
   }else if(kind==='loaded'){
    await action('fly');await wait('closed');await pause();const s=await save(),v=s.vehicles[s.seat],crate=s.freight.crates[0];
    assert.equal(v.airborne,true);assert.equal(v.rampOpen,false);assert.equal(crate.state,'dropship');assert.equal(crate.x,v.x);assert.equal(crate.y,v.y);checks.push('takeoff with stowed freight closes access and keeps the single payload');
   }else{
    await action('interact');await page.waitForFunction(()=>document.querySelector('#toast').textContent.includes('Dégagez'));
    await action('board');await page.waitForFunction(()=>document.querySelector('#toast').textContent.includes('Dégagez'));
    await pause();const s=await save();assert.equal(s.seat,-1);assert.equal(s.vehicles.find(v=>v.kind==='dropship').rampOpen,false);
    checks.push('parked obstruction rejects E and V without moving payload or pilot');
   }
   const metrics=await read();assert.ok(metrics.meshCount<=48);assert.equal(metrics.additionalImages,0);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);
   reports.push({width,height,kind,offline,seededValidStart:true,checks,metrics,errors});await context.close();console.log('PASS',width,kind);
  }
  fs.writeFileSync(path.join(out,'ramp-ui.json'),JSON.stringify({browser:browser.version(),reports},null,2)+'\n');
  console.log('PASS 10 real UI contexts: ramp, people, litter, freight, blocked access, interruption and restoration');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
