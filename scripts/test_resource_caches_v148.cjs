// node scripts/test_resource_caches_v148.cjs <output> [source-origin]
// Real source pages and renderer APIs. With no origin, serve the repository on
// an ephemeral 127.0.0.1 port, and close that server when the recipe finishes.
// Cache estimates describe JS-retained images/surfaces, NOT browser/GPU memory.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,'..'),out=process.argv[2];assert.ok(out);
const types={'.html':'text/html','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.wav':'audio/wav','.svg':'image/svg+xml'};
async function serve(){
 const server=http.createServer((request,response)=>{
  const route=decodeURIComponent(new URL(request.url,'http://127.0.0.1').pathname);
  if(route==='/favicon.ico'){response.writeHead(204);response.end();return}
  const file=path.resolve(root,'.'+route);
  if(!file.startsWith(root+path.sep)||!/^\/(prototype|assets)\//.test(route)||!types[path.extname(file)]||!fs.existsSync(file)||!fs.statSync(file).isFile()){
   response.writeHead(404);response.end();return;
  }
  response.writeHead(200,{'Content-Type':types[path.extname(file)],'Cache-Control':'no-cache'});fs.createReadStream(file).pipe(response);
 });
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
 return{server,origin:'http://127.0.0.1:'+server.address().port};
}
(async()=>{
 fs.mkdirSync(out,{recursive:true});let server,browser;
 const errors=[],httpErrors=[],failedRequests=[],requests=[];
 try{
  const local=process.argv[3]?{origin:process.argv[3]}:await serve();server=local.server;const origin=local.origin;
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'});
  const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  await context.route(/^https?:/,route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort());
  context.on('page',page=>{
   page.on('pageerror',error=>errors.push(String(error)));
   page.on('response',response=>{if(response.status()>=400)httpErrors.push({status:response.status(),url:response.url()})});
   page.on('requestfailed',request=>failedRequests.push({url:request.url(),error:request.failure()?.errorText}));
   page.on('request',request=>requests.push(request.url()));
  });
  const page=await context.newPage();
  await page.addInitScript(()=>{localStorage.setItem('as-volume','0');localStorage.setItem('as-reduced-fx','1')});
  await page.goto(origin+'/prototype/galerie-marine.html',{waitUntil:'networkidle'});
  await page.waitForFunction(()=>document.querySelector('#phase')?.textContent.length>0);
  const civilian=await page.evaluate(async()=>{
   const api=await import('/prototype/civilian-views.mjs');
   const appearance=await import('/prototype/marine-appearance.mjs');
   const check=(test,message)=>{if(!test)throw new Error(message)};
   const wait=()=>new Promise(resolve=>requestAnimationFrame(resolve));
   const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
   const g=canvas.getContext('2d',{willReadFrequently:true});
   function pixels(){const rgba=g.getImageData(0,0,256,256).data;let hash=2166136261,opaque=0;for(let i=0;i<rgba.length;i++){hash=Math.imul(hash^rgba[i],16777619);if(i%4===3&&rgba[i])opaque++}return{hash:hash>>>0,opaque}}
   const costumes=Object.keys(appearance.NOSTROMO_COSTUMES),samples=[];
   let firstFrame,firstHash,peakImages=0,peakTints=0,peakEstimate=0;
   api.clearCivilianViews();const clearedBefore=api.civilianViewMetrics();
   check(clearedBefore.retainedImages===0&&clearedBefore.tintSurfaces===0,'civilian clear before');
   async function draw(part,pose,costume,direction){
    const angle=direction*Math.PI/4,start=performance.now();let frame;
    while(!(frame=api.civilianFrame(part,pose,costume,angle))){check(performance.now()-start<10000,'civilian timeout '+[part,pose,costume,direction]);await wait()}
    check(frame.complete&&frame.naturalWidth===384&&frame.naturalHeight===384,'civilian decoded dimensions');
    const source=part==='torso'?/\/assets\/characters\/nostromo_civilians\/v151\//:/\/assets\/characters\/nostromo_civilians\/v148\//;
    check(frame.src&&!frame.src.includes('undefined')&&source.test(frame.src),'civilian URL');
    g.clearRect(0,0,256,256);g.save();g.translate(128,128);
    check(api.drawCivilianPart(g,angle,200,0,part,pose,costume,appearance.NOSTROMO_COSTUMES[costume],appearance.drawCarriedWeaponDetails),'civilian direct drawing');
    g.restore();const direct=pixels();check(direct.opaque>100,'civilian nonempty pixels');
    g.clearRect(0,0,256,256);g.save();g.translate(128,128);
    appearance.drawMarinePart(g,frame,angle,200,0,part,pose,costume);g.restore();
    check(pixels().hash===direct.hash,'civilian real marine-appearance hook differs');
    const metrics=api.civilianViewMetrics();
    check(metrics.retainedImages<=api.CIVILIAN_CACHE_LIMITS.images,'civilian image bound');
    check(metrics.tintSurfaces<=api.CIVILIAN_CACHE_LIMITS.tintSurfaces,'civilian tint bound');
    peakImages=Math.max(peakImages,metrics.retainedImages);peakTints=Math.max(peakTints,metrics.tintSurfaces);peakEstimate=Math.max(peakEstimate,metrics.retainedDecodedBytesEstimate);
    return{frame,sample:{part,pose,costume,direction,src:frame.src,...direct,metrics}};
   }
   for(const costume of costumes)for(let direction=0;direction<8;direction++){
    const result=await draw('torso','nostromo_incinerator',costume,direction);
    if(!firstFrame){firstFrame=result.frame;firstHash=result.sample.hash}samples.push(result.sample);
   }
   for(let gait=0;gait<8;gait++)for(let direction=0;direction<8;direction++)samples.push((await draw('legs','walk_'+gait,costumes[(gait+direction)%4],direction)).sample);
   check(samples.length===96&&new Set(samples.map(sample=>sample.src)).size===96,'civilian unique 96 source views');
   for(const costume of costumes)check(new Set(samples.filter(sample=>sample.part==='torso'&&sample.costume===costume).map(sample=>sample.hash)).size===8,'civilian eight torso views '+costume);
   check(peakImages===24&&peakTints===16,'civilian limits actually exercised');
   check(firstFrame.getAttribute('src')===null,'civilian eviction did not release the original Image src');
   const revived=await draw('torso','nostromo_incinerator',costumes[0],0);
   check(revived.frame!==firstFrame&&revived.sample.hash===firstHash,'civilian reload after eviction');
   const afterSweep=api.civilianViewMetrics();api.clearCivilianViews();const afterClear=api.civilianViewMetrics();
   check(afterClear.retainedImages===0&&afterClear.tintSurfaces===0,'civilian clear after');
   return{apiUsed:['civilianFrame','drawCivilianPart','drawMarinePart','civilianViewMetrics','clearCivilianViews','CIVILIAN_CACHE_LIMITS'],sourceViews:96,samples,peakImages,peakTints,peakRetainedPixelBytesEstimate:peakEstimate,clearedBefore,afterSweep,afterClear,revisitAfterEviction:revived.sample};
  });
  await page.goto(origin+'/prototype/expedition.html?monde=hadley',{waitUntil:'networkidle'});
  await page.locator('#screen').waitFor({state:'attached'});
  await page.locator('#pause').evaluate(button=>button.click());
  const transport=await page.evaluate(async()=>{
   const api=await import('/prototype/world-transport-views.mjs');
   const vehicles=await import('/prototype/world-vehicles.mjs');
   const running=await import('/prototype/world-apc-running.mjs');
   const check=(test,message)=>{if(!test)throw new Error(message)},wait=()=>new Promise(resolve=>requestAnimationFrame(resolve));
   const art=vehicles.loadVehicleArt(),samples=[],canvas=document.createElement('canvas');canvas.width=canvas.height=384;
   const g=canvas.getContext('2d',{willReadFrequently:true});let peakApc=0,peakDropship=0,peakEstimate=0,peakWheels=0;
   function metrics(){const info=api.transportViewCacheInfo(art);check(info.apc<=info.limitPerKind&&info.dropship<=info.limitPerKind,'transport cache bound');
    const retained=Object.fromEntries(['apc','dropship'].map(kind=>[kind,Object.values(art.transportViews[kind]).filter(image=>image.getAttribute('src')).length]));
    check(info.apc===retained.apc&&info.dropship===retained.dropship,'transport metric differs from retained src attributes');
    peakApc=Math.max(peakApc,info.apc);peakDropship=Math.max(peakDropship,info.dropship);peakEstimate=Math.max(peakEstimate,info.estimatedBytes);return{...info,retainedSrcAttributes:retained};}
   async function ready(vehicle){const start=performance.now();let frame;
    while(!(frame=api.transportFrame(vehicle,art))){check(performance.now()-start<10000,'transport timeout '+vehicle.kind+' '+vehicle.heading);await wait()}
    // Finish adjacent heading prefetch before moving again; cancellation is
    // otherwise normal during rapid turns and would obscure network failures.
    await Promise.all(Object.values(art.transportViews[vehicle.kind]).filter(image=>image.getAttribute('src')).map(image=>image.decode()));
    check(frame.complete&&frame.naturalWidth===768&&frame.naturalHeight===768,'transport decoded dimensions');
    check(api.transportIsPresented(vehicle),'transport presentation flag');return frame;
   }
   function draw(vehicle){
    g.clearRect(0,0,384,384);g.save();g.translate(192,192);g.scale(260/api.TRANSPORT_SPANS[vehicle.kind],260/api.TRANSPORT_SPANS[vehicle.kind]);g.translate(-vehicle.x,-vehicle.y);
    check(api.drawTransportView(g,vehicle,art,{time:0,reduced:true}),'transport true draw');g.restore();
    const rgba=g.getImageData(0,0,384,384).data;let hash=2166136261,opaque=0;for(let i=0;i<rgba.length;i++){hash=Math.imul(hash^rgba[i],16777619);if(i%4===3&&rgba[i])opaque++}check(opaque>100,'transport nonempty pixels');return{hash:hash>>>0,opaque};
   }
   for(const kind of ['apc','dropship'])for(const image of Object.values(art.transportViews[kind]))check(typeof image.dataset.poseSrc==='string'&&!image.dataset.poseSrc.includes('undefined')&&image.dataset.poseSrc.endsWith('.webp'),'transport URL');
   check(metrics().apc===0&&metrics().dropship===0,'transport starts lazy');
   for(const kind of ['apc','dropship']){
    const vehicle=vehicles.makeVehicle({kind,x:0,y:0,heading:0,zone:'cache-test'});
    for(let heading=0;heading<16;heading++){
     vehicle.heading=heading*Math.PI/8;const frame=await ready(vehicle),pixels=draw(vehicle);
     samples.push({kind,heading,src:frame.src,...pixels,metrics:metrics()});
    }
    check(new Set(samples.filter(sample=>sample.kind===kind).map(sample=>sample.hash)).size===16,'transport distinct 16 headings '+kind);
   }
   check(peakApc===4&&peakDropship===4,'transport limit actually exercised');
   const revisits=[];
   for(const kind of ['apc','dropship']){
    const image=art.transportViews[kind].h06;check(image.getAttribute('src')===null,'transport heading6 was not evicted');
    const vehicle=vehicles.makeVehicle({kind,x:0,y:0,heading:6*Math.PI/8,zone:'cache-test'});
    await ready(vehicle);const pixels=draw(vehicle);check(pixels.hash===samples.find(sample=>sample.kind===kind&&sample.heading===6).hash,'transport reload changed pixels');
    revisits.push({kind,heading:6,...pixels,metrics:metrics()});
   }
   // Exercise the wheel-surface cache by real signed travel at a loaded cap.
   running.clearApcWheelCache();const moving=vehicles.makeVehicle({kind:'apc',x:0,y:0,heading:6*Math.PI/8,zone:'cache-test'});moving.speed=10;
   await ready(moving);
   for(let step=0;step<128;step++){
    moving.x+=.2*Math.cos(moving.heading);moving.y+=.2*Math.sin(moving.heading);
    g.save();g.translate(192,192);g.scale(12,12);g.translate(-moving.x,-moving.y);vehicles.drawVehicle(g,moving,art,{time:step/60,reduced:false});g.restore();
    const wheels=running.apcWheelCacheInfo();check(wheels.entries<=wheels.limit,'wheel surface cache bound');peakWheels=Math.max(peakWheels,wheels.entries);metrics();
   }
   check(peakWheels===64,'wheel cache limit actually exercised');
   return{apiUsed:['loadVehicleArt','makeVehicle','transportFrame','drawTransportView','drawVehicle','transportViewCacheInfo','transportIsPresented','apcWheelCacheInfo','clearApcWheelCache'],headingsPerKind:16,samples,peakApc,peakDropship,peakRetainedPixelBytesEstimate:peakEstimate,revisits,afterSweep:metrics(),wheelTravelSteps:128,peakWheels,wheelSnapshot:running.apcWheelCacheInfo()};
  });
  assert.deepEqual(errors,[]);assert.deepEqual(httpErrors,[]);
  const unexpected=failedRequests.filter(request=>!request.error?.includes('ERR_ABORTED'));assert.deepEqual(unexpected,[]);
  assert.ok(new Set(requests.filter(url=>url.includes('/nostromo_civilians/v148/'))).size>=64);
  assert.ok(new Set(requests.filter(url=>url.includes('/nostromo_civilians/v151/'))).size>=32);
  assert.equal(new Set(requests.filter(url=>url.includes('/vehicles/expedition/v148/apc/'))).size,16);
  assert.equal(new Set(requests.filter(url=>url.includes('/vehicles/expedition/v150/dropship/'))).size,16);
  const report={version:'v1.48',browser:browser.version(),origin,scope:'Current source gallery and expedition graphs, not packaged baseline; real browser images and real drawing APIs.',memoryQualification:'API counts and width*height*4 estimates cover JS-retained source images/canvas surfaces only. Browser decoded-image cache, GPU, process RSS and physical mobile memory were not measured. Clearing src or dropping map entries does not prove immediate memory release.',civilian,transport,errors,httpErrors,failedRequests,requests:requests.length};
  fs.writeFileSync(path.join(out,'resource-caches.json'),JSON.stringify(report,null,2)+'\n');
  console.log('PASS 96 civilian views, 32 transport caps, bounds 24/16 + 4 per kind + 64 wheel surfaces; no page/HTTP errors');
 }finally{
  if(browser)await browser.close();
  if(server){server.closeAllConnections();await new Promise(resolve=>server.close(resolve))}
 }
})().catch(error=>{console.error(error);process.exitCode=1;});
