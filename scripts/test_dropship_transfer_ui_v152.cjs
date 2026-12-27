// Real E/V/F and desktop/touch menus. Fixtures only seed valid starting saves.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const out=process.argv[2];assert.ok(out);
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const local=n=>import(path.resolve('prototype',n+'.mjs'));
 const {hadley}=await local('world-hadley'),{beginWorld,stepWorld,encodeWorld,decodeWorld}=await local('world-engine');
 const {dropshipRampFoot}=await local('world-dropship-ramp'),{stretcherAction}=await local('world-stretcher');
 const {carryFreight}=await local('world-freight'),{newProfile,PROFILE_KEY}=await local('meta');
 const key='aliens-survivor-expedition-1-hadley',profile=newProfile();
 function fixture(kind){
  const s=beginWorld(hadley),v=s.vehicles[1],foot=dropshipRampFoot(v);Object.assign(s.player,foot);
  if(kind==='medical'){
   Object.assign(s.stretcher.sacha,foot);stretcherAction(hadley,s,'start','sacha');
   for(let i=0;i<600&&s.stretcher.phase!=='carry';i++)stepWorld(hadley,s,{},1/60);
   assert.equal(s.stretcher.phase,'carry');
  }
  if(kind==='freight'){
   const l=s.vehicles[2];Object.assign(l,{x:v.x-15,y:v.y,heading:0});s.seat=2;Object.assign(s.player,{x:l.x,y:l.y});
   s.freight.crates[0].state='held';carryFreight(l,s.freight.crates[0]);
  }
  assert.ok(decodeWorld(encodeWorld(s),hadley));return s;
 }
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'}),reports=[];
 try{
  for(const [width,height] of [[1440,900],[390,844]])for(const kind of ['boarding','medical','freight']){
   const context=await browser.newContext({viewport:{width,height},hasTouch:width<900,isMobile:width<900,deviceScaleFactor:width<900?2:1}),page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(String(e)));
   await page.route('**/*',r=>{
    const u=new URL(r.request().url()),file=u.pathname.slice(1);
    if(u.origin!=='http://localhost:8176'||!/^prototype\/[a-z\d_.\/-]+\.(mjs|html|css|json|svg)$|^assets\/[a-z\d_.\/-]+\.(png|webp|wav|svg)$/i.test(file))return r.abort();
    return r.fulfill({path:file,contentType:({'.mjs':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.wav':'audio/wav','.svg':'image/svg+xml'})[path.extname(file)]});
   });
   await page.addInitScript(({key,raw,profileKey,profile})=>{
    if(!localStorage.getItem('transfer152-start')){localStorage.setItem(key,raw);localStorage.setItem(profileKey,JSON.stringify(profile));localStorage.setItem('transfer152-start','1');localStorage.setItem('as-volume','0');localStorage.setItem('as-reduced-fx','0')}
   },{key,raw:encodeWorld(fixture(kind)),profileKey:PROFILE_KEY,profile});
   await page.goto('http://localhost:8176/prototype/expedition.html?monde=hadley',{waitUntil:'networkidle'});
   const action=name=>width<900?page.locator('[data-act="'+name+'"]').click():page.keyboard.press(({interact:'e',board:'v',fly:'f'})[name]);
   const pause=async()=>{await page.locator('#pause').click();await page.locator('#field-pause').waitFor({state:'visible'})};
   const resume=()=>page.locator('#resume').click();
   const save=async()=>{await page.locator('#save').click();const raw=await page.evaluate(key=>localStorage.getItem(key),key),s=decodeWorld(raw,hadley);assert.ok(s);return s};
   const capture=async name=>{
    await page.screenshot({path:path.join(out,kind+'-'+name+'-'+width+'.png')});
    const data=await page.locator('#screen').evaluate(c=>c.toDataURL());
    fs.writeFileSync(path.join(out,kind+'-'+name+'-canvas-'+width+'.png'),Buffer.from(data.split(',')[1],'base64'));
   };
   await action(kind==='boarding'?'board':'interact');await page.waitForTimeout(900);await pause();
   let s=await save();assert.equal(s.dropshipTransfer.kind,kind);assert.ok(s.dropshipTransfer.elapsed>0&&s.dropshipTransfer.elapsed<s.dropshipTransfer.duration);
   assert.equal(s.seat,kind==='freight'?2:-1);if(kind==='medical')assert.equal(s.stretcher.phase,'carry');if(kind==='freight')assert.equal(s.freight.crates[0].state,'held');
   const phase=s.dropshipTransfer.elapsed,pixels=await page.locator('#screen').evaluate(c=>c.toDataURL());await page.waitForTimeout(150);
   assert.equal((await save()).dropshipTransfer.elapsed,phase);assert.equal(await page.locator('#screen').evaluate(c=>c.toDataURL()),pixels);await capture('pending');
   await page.reload({waitUntil:'domcontentloaded'});await pause();await page.waitForLoadState('networkidle');s=await save();assert.equal(s.dropshipTransfer.kind,kind);assert.ok(s.dropshipTransfer.elapsed>=phase);await resume();
   if(kind==='medical'){
    if(width<900){await page.locator('#squad').click();await page.locator('#recovery-open').click()}else await page.keyboard.press('l');
    await page.locator('#medevac-open').click();await page.locator('[data-medevac="cancel"]').click();
    await capture('cancel-menu');await page.locator('#squad-close').click();
   }else await action(kind==='boarding'?'fly':'interact');
   await pause();s=await save();assert.equal(s.dropshipTransfer,undefined);assert.equal(s.seat,kind==='freight'?2:-1);assert.equal(s.vehicles[1].airborne,false);
   await resume();await action(kind==='boarding'?'board':'interact');await page.waitForTimeout(5100);await pause();s=await save();
   assert.equal(s.dropshipTransfer,undefined);assert.equal(s.seat,kind==='freight'?2:1);
   if(kind==='medical'){assert.equal(s.stretcher.phase,'aboard');assert.equal(s.medevac.carrier,'dropship')}
   if(kind==='freight'){assert.equal(s.freight.crates[0].state,'dropship');assert.equal(s.freight.crates.filter(c=>c.id==='A').length,1)}
   await capture('committed');
   if(kind==='boarding'){await resume();await action('fly');await page.waitForTimeout(800);await pause();s=await save();assert.equal(s.vehicles[1].airborne,true);assert.equal(s.vehicles[1].rampOpen,false)}
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);
   reports.push({width,height,kind,seededValidStart:true,pendingElapsed:phase,pauseExact:true,pendingRestored:true,cancelBeforeOwnership:true,uniqueCommit:true,realControls:true,errors});
   await context.close();console.log('PASS',width,kind);
  }
  fs.writeFileSync(path.join(out,'transfer-ui.json'),JSON.stringify({browser:browser.version(),reports},null,2)+'\n');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
