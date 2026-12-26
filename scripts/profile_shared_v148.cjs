// node scripts/profile_shared_v148.cjs http://127.0.0.1:8828
// Compare identical v1.47 snapshots with embedded and shared resources.
// RSS is a sum of process resident sets, not unique or GPU memory.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const origin=process.argv[2]||'http://127.0.0.1:8828';
(async()=>{
 const {newProfile,PROFILE_KEY}=await import(path.resolve('prototype/meta.mjs'));
 const profile=newProfile();delete profile.progression;profile.version=3;
 const results=[];
 for(const [scene,file,ready] of [
  ['menu','Aliens-Survivor-Accueil.html','#title-enter'],
  ['survival','Aliens-Survivor.html?contrat=mission_survival_f79','#game'],
  ['expedition','Aliens-Survivor-Expeditions.html?monde=hadley','#screen']
 ])for(const format of ['standalone','shared']){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--enable-precise-memory-info']});
  try{
   const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true,reducedMotion:'reduce'});
   const page=await context.newPage(),errors=[];let requests=0;
   page.on('pageerror',e=>errors.push(String(e)));
   await page.route(/^https?:/,r=>r.request().url().startsWith(origin+'/')?r.continue():(errors.push(r.request().url()),r.abort()));
   page.on('request',r=>{if(r.url().startsWith(origin+'/'))requests++});
   await page.addInitScript(({key,profile})=>{localStorage.setItem(key,JSON.stringify(profile));localStorage.setItem('as-volume','0');localStorage.setItem('as-reduced-fx','1')},{key:PROFILE_KEY,profile});
   const start=Date.now();
   await page.goto(origin+'/'+format+'/'+file,{waitUntil:'networkidle',timeout:120000});
   await page.locator(ready).waitFor({state:'attached'});
   if(scene==='menu'){await page.locator('#studio-skip').click();await page.locator('#title-enter').click()}
   await page.waitForTimeout(1000);
   const coldMs=Date.now()-start;
   const session=await context.newCDPSession(page);
   await session.send('HeapProfiler.collectGarbage');
   const heap=await session.send('Runtime.getHeapUsage');
   const timing=await page.evaluate(()=>({
    bytes:performance.getEntriesByType('navigation').reduce((n,x)=>n+x.transferSize,0)+performance.getEntriesByType('resource').reduce((n,x)=>n+x.transferSize,0),
    images:document.images.length,canvasPixels:[...document.querySelectorAll('canvas')].reduce((n,c)=>n+c.width*c.height,0)
   }));
   let rssKiB=null;
   try{
    const b=await browser.newBrowserCDPSession(),p=await b.send('SystemInfo.getProcessInfo');
    rssKiB=p.processInfo.reduce((sum,item)=>{try{return sum+Number(fs.readFileSync('/proc/'+item.id+'/status','utf8').match(/^VmRSS:\s+(\d+)/m)?.[1]||0)}catch{return sum}},0);
   }catch{}
   assert.deepEqual(errors,[]);assert.ok(timing.bytes>0&&heap.usedSize>0);
   const row={scene,format,coldMs,transferredBytes:timing.bytes,requests,jsHeapBytes:heap.usedSize,embedderHeapBytes:heap.embedderHeapUsedSize??null,rssKiB,...timing,errors};
   results.push(row);console.error(scene,format,'bytes',timing.bytes,'heap',heap.usedSize,'rssKiB',rssKiB);
  }finally{await browser.close()}
 }
 console.log(JSON.stringify({version:'v1.48',scope:'identical v1.47 visuals and one cold 390x844 DPR2 context per row; shared computer; no physical phone; timing is not a stable benchmark',results},null,2));
})().catch(err=>{console.error(err);process.exitCode=1;})
