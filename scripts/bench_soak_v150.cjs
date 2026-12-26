// node scripts/bench_soak_v150.cjs OUTPUT [--baseline SHA] [--seconds 600]
// Replays actual Canvas renderers over fixed kinematic fixtures. Combat/UI are
// tested separately. Both ten-minute builds must run serially, without our
// asset renders or other browser tests competing for the computer.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process'),{createHash}=require('node:crypto');
const out=process.argv[2];assert.ok(out);
const arg=name=>{const i=process.argv.indexOf(name);return i<0?null:process.argv[i+1]};
const baseline=arg('--baseline'),seconds=Number(arg('--seconds')||600);assert.ok(seconds>=6&&seconds<=600);
if(baseline)assert.match(baseline,/^[a-f0-9]{7,40}$/);
const origin='http://localhost:8176',seed=1502026,files=new Map();
const definition={seed,seconds,viewport:[390,844],dpr:2,scenes:['horde','convoy','extract'],profiles:['standard','lightCanvas'],hordeCounts:[100,260,500,1500],effects:'active in both canvas-density profiles'};
const sha=b=>createHash('sha256').update(b).digest('hex');
const trace=createHash('sha256');
for(const scene of definition.scenes)for(const profile of definition.profiles)for(let tick=0;tick<Math.ceil(seconds/6*60);tick++){
 const t=tick/60,x=scene==='convoy'?1031+12*Math.sin(.63*t):999+1.6*Math.sin(t),population=scene==='convoy'?0:scene==='horde'?[100,260,500,1500][Math.min(3,Math.floor(t/(seconds/24)))]:100;
 trace.update(JSON.stringify([scene,profile,tick,+x.toFixed(8),453,+t.toFixed(8),population,seed])+'\n');
}
const inputTraceSha256=trace.digest('hex');
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const started=Date.now(),loadStart=os.loadavg(),errors=[],httpErrors=[],cancellations=[];
 const executablePath=process.env.CHROMIUM_PATH||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':chromium.executablePath());
 const browser=await chromium.launch({executablePath,args:['--disable-gpu','--enable-precise-memory-info']});
 try{
  const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true});
  const page=await context.newPage();page.on('pageerror',e=>errors.push(String(e)));
  page.on('requestfailed',r=>cancellations.push({url:r.url(),error:r.failure()?.errorText}));
  page.on('response',r=>{if(r.status()>=400)httpErrors.push([r.status(),r.url()])});
  await page.route('**/*',async r=>{
   const u=new URL(r.request().url()),file=u.pathname.slice(1);
   if(u.origin!==origin){errors.push('external '+u.href);return r.abort()}
   if(!file)return r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;overflow:hidden}canvas{display:block}</style><canvas></canvas>'});
   if(file==='favicon.ico')return r.fulfill({status:204,body:''});
   if(!/^(prototype\/[a-z\d_-]+\.mjs|assets\/[a-z\d_.\/-]+\.(png|webp))$/i.test(file))return r.fulfill({status:404,body:file});
   try{
    if(!files.has(file))files.set(file,baseline&&file.startsWith('prototype/')?execFileSync('git',['show',baseline+':'+file],{maxBuffer:10*1024*1024}):fs.readFileSync(file));
    return r.fulfill({contentType:file.endsWith('.mjs')?'text/javascript':file.endsWith('.webp')?'image/webp':'image/png',body:files.get(file)});
   }catch(e){httpErrors.push(['file',file,String(e)]);return r.fulfill({status:404,body:file})}
  });
  await page.goto(origin);
  await page.evaluate(async({seed,baseline})=>{
   localStorage.setItem('as-volume','0');localStorage.setItem('as-reduced-fx','0');
   const {beginWorld,interact}=await import('/prototype/world-engine.mjs');
   const {hadley}=await import('/prototype/world-hadley.mjs'),{hadleyHorde}=await import('/prototype/world-horde.mjs');
   const {mobilize}=await import('/prototype/world-specialists.mjs');
   const {drawScene,loadWorldArt}=await import('/prototype/world-render.mjs');
   const {initialWarriorMotion,WARRIOR}=await import('/prototype/core.mjs');
   const {recordWarriorImpact}=await import('/prototype/warrior-trauma.mjs');
   const transport=await import('/prototype/world-transport-views.mjs'),wheels=await import('/prototype/world-apc-running.mjs');
   const civilian=await import('/prototype/civilian-views.mjs'),trauma=await import('/prototype/warrior-trauma-art.mjs');
   const reaction=baseline?null:await import('/prototype/warrior-reactions.mjs');
   const team=await import('/prototype/world-team-reload.mjs');
   const interaction=baseline?null:await import('/prototype/civilian-interactions.mjs');
   const ramp=baseline?null:await import('/prototype/world-dropship-ramp.mjs');
   const canvas=document.querySelector('canvas'),g=canvas.getContext('2d',{alpha:false,willReadFrequently:true}),art=loadWorldArt(hadley);
   canvas.style.width=innerWidth+'px';canvas.style.height=innerHeight+'px';
   canvas.width=innerWidth*2;canvas.height=innerHeight*2;g.setTransform(2,0,0,2,0,0);
   drawScene(g,innerWidth,innerHeight,hadley,beginWorld(hadley),art,null);
   const seen=new Set(),images=[];
   function collect(o){if(!o||typeof o!=='object'||seen.has(o))return;seen.add(o);if(o instanceof Image){if(o.getAttribute('src'))images.push(o)}else if(!(o instanceof HTMLCanvasElement))Object.values(o).forEach(collect)}
   collect(art);await Promise.all(images.map(i=>i.decode()));await document.fonts.ready;
   let imageDraws=0;const image=g.drawImage.bind(g);g.drawImage=(...args)=>{imageDraws++;return image(...args)};
   window.soakProgress={scene:'ready',elapsed:0};
   window.measureSoak=async({scene,profile,duration})=>{
    const convoy=scene==='convoy',world=convoy?hadley:hadleyHorde,s=beginWorld(world);
    for(let i=0;i<3;i++)interact(world,s);mobilize(world,s);
    if(s.squad.members.filter(m=>m.recruited).length!==6)throw Error('six-member fixture absent');
    const actors=Array.from({length:1500},(_,i)=>({id:i+1,type:'warrior',kind:i%5?'warrior':'hugger',zone:s.zone,hp:1e9,moving:true,motion:initialWarriorMotion({x:1,y:0},{x:0,y:0})}));
    if(convoy){s.seat=s.vehicles.findIndex(v=>v.kind==='apc');s.convoy.mode='auto';s.squad.members.forEach(m=>m.aboard=true);Object.assign(s.convoy.escort,{state:'close',heading:0});s.medevac.carrier='apc';s.stretcher.stability=78;}
    const density=profile==='lightCanvas'?1:2;canvas.width=innerWidth*density;canvas.height=innerHeight*density;g.setTransform(density,0,0,density,0,0);
    const intervals=new Float32Array(48000),work=new Float32Array(48000),population=new Uint16Array(48000),buckets=[],hashes=[];
    let first,last,count=0,drawn=0,nextSample=0,dropped=0;const counts=new Set();
    const thumb=document.createElement('canvas');thumb.width=thumb.height=32;const thumbnail=thumb.getContext('2d',{willReadFrequently:true});
    function caches(){return {transport:transport.transportViewCacheInfo(art.vehicles),wheels:wheels.apcWheelCacheInfo(),civilian:civilian.civilianViewMetrics(),trauma:trauma.warriorTraumaArtMetrics(),reaction:reaction?.warriorReactionMetrics?.()??null,team:team.teamReloadCacheInfo(),interaction:interaction?.civilianInteractionMetrics?.()??null,ramp:ramp?.dropshipRampMetrics?.()??null}}
    function fixture(t){
     const tick=Math.floor(t*60);t=tick/60;const x=convoy?1031+12*Math.sin(.63*t):999+1.6*Math.sin(t),y=453;
     s.time=79+tick/60;s.tick=Math.floor(s.time*60);Object.assign(s.player,{x,y,heading:t,moving:true,stride:tick*80/60%40});
     if(convoy){Object.assign(s.vehicles[s.seat],{x,y,heading:.25*Math.sin(t*.3),speed:7.56*Math.cos(.63*t)});Object.assign(s.convoy.escort,{x:x-7,y:y-6});return}
     const sizes=[100,260,500,1500],size=scene==='horde'?sizes[Math.min(3,Math.floor(t/(duration/4)))]:100;
     s.horde.enemies=actors.slice(0,size);counts.add(size);
     s.time=s.horde.elapsed=900+tick/60;s.horde.hold=scene==='extract'?1+tick/60%28:0;
     s.squad.members.forEach((m,i)=>Object.assign(m,{zone:s.zone,x:x+2*i-5,y:y+2,heading:i+t,moving:true,stride:(6*i+tick*80/60)%40}));
     for(let i=0;i<size;i++){
      const e=actors[i],a=i*2.39996+.41*t+(seed%23)*.01,r=4+i%14;
      Object.assign(e,{x:x+r*Math.cos(a),y:y+r*Math.sin(a),heading:a+Math.PI});
      e.motion.heading=Math.atan2(Math.sin(e.heading),Math.cos(e.heading));
      e.motion.facing=['east','southeast','south','southwest','west','northwest','north','northeast'][((Math.round(e.motion.heading/(Math.PI/4))%8)+8)%8];
      e.motion.phase='prowl';e.motion.stride=(tick+i*7)%80/80*WARRIOR.strideLength;
      if((tick+i*13)%180<2&&e.kind==='warrior'){
       const part=Math.floor(i/5)%5,c=Math.cos(e.heading),q=Math.sin(e.heading),side=part%2?-1:1;
       const from=part===4?{x:e.x-c*4,y:e.y-q*4}:part<2?{x:e.x+c*4-q*side,y:e.y+q*4+c*side}:{x:e.x-q*side*4,y:e.y+c*side*4};
       const point={x:e.x+(part<2?.1:-.1)*c-q*side*.2,y:e.y+(part<2?.1:-.1)*q+c*side*.2};
       recordWarriorImpact(s,e,1,from,'weapon_m41a',point);
      }
     }
    }
    for(let i=0;i<8;i++){fixture(i/60);drawScene(g,innerWidth,innerHeight,world,s,art,null,profile==='lightCanvas')}
    await new Promise((resolve,reject)=>{
     function frame(now){try{
      first??=now;const t=(now-first)/1000,start=performance.now();
      if(last!==undefined){if(count<intervals.length)intervals[count]=now-last;else dropped++}
      last=now;fixture(t);const oldDraws=imageDraws;drawScene(g,innerWidth,innerHeight,world,s,art,null,profile==='lightCanvas');g.getImageData(0,0,1,1);drawn+=imageDraws-oldDraws;
      if(count<work.length){work[count]=performance.now()-start;population[count]=s.horde?.enemies.length??0}
      if(t>=nextSample){
       thumbnail.drawImage(canvas,0,0,32,32);const pixels=thumbnail.getImageData(0,0,32,32).data;let hash=0;for(const value of pixels)hash=Math.imul(hash^value,16777619);
       hashes.push(hash);buckets.push({elapsed:t,frames:count,heapBytes:performance.memory?.usedJSHeapSize??null,caches:caches(),pixelHash:hash});nextSample+=Math.min(10,duration/3);
      }
      window.soakProgress={scene,profile,elapsed:t,frames:count};count++;
      if(t<duration)requestAnimationFrame(frame);else resolve();
     }catch(e){reject(e)}}requestAnimationFrame(frame);
    });
    function stats(a,n,selected=null){const values=Array.from(a.slice(0,n)).filter((v,i)=>v>0&&(selected===null||population[i]===selected)).sort((a,b)=>a-b);return {samples:values.length,p50Ms:values[Math.ceil(values.length*.5)-1],p95Ms:values[Math.ceil(values.length*.95)-1],p99Ms:values[Math.ceil(values.length*.99)-1],maximumMs:values.at(-1),over50Ms:values.filter(v=>v>50).length}}
    const elapsed=(last-first)/1000;
    return {scene,profile,elapsed,frames:count,droppedSamples:dropped,imageDraws:drawn,populations:[...counts],perPopulation:[...new Set(population.slice(0,Math.min(count,population.length)))].map(size=>({count:size,intervals:stats(intervals,Math.min(count,intervals.length),size),work:stats(work,Math.min(count,work.length),size)})),intervals:stats(intervals,Math.min(count,intervals.length)),work:stats(work,Math.min(count,work.length)),buckets,changedPixelHashes:new Set(hashes).size,caches:caches(),fps:(count-1)/elapsed};
   };
  },{seed,baseline:!!baseline});
  const rows=[];let progressBusy=false;
  const timer=setInterval(async()=>{if(progressBusy)return;progressBusy=true;try{console.error(JSON.stringify(await page.evaluate(()=>window.soakProgress)))}catch{}finally{progressBusy=false}},30000);
  try{
   for(const scene of definition.scenes)for(const profile of definition.profiles){
    const row=await page.evaluate(a=>window.measureSoak(a),{scene,profile,duration:seconds/6});rows.push(row);
    fs.writeFileSync(path.join(out,'progress.json'),JSON.stringify(rows,null,2));
    assert.ok(row.elapsed>=seconds/6&&row.frames>2&&row.imageDraws>100&&row.changedPixelHashes>1&&row.droppedSamples===0,JSON.stringify({scene,profile,elapsed:row.elapsed,frames:row.frames,imageDraws:row.imageDraws,changedPixelHashes:row.changedPixelHashes,droppedSamples:row.droppedSamples}));
    await page.screenshot({path:path.join(out,scene+'-'+profile+'.png')});console.error('completed',scene,profile,row.elapsed.toFixed(2),row.fps.toFixed(1));
   }
  }finally{clearInterval(timer)}
  assert.deepEqual(errors,[]);assert.deepEqual(httpErrors,[]);
  const report={version:'v1.50',baseline,parentHead:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),moduleSha256:Object.fromEntries([...files].filter(([p])=>p.endsWith('.mjs')).map(([p,b])=>[p,sha(b)])),browser:browser.version(),definition,definitionSha256:sha(JSON.stringify(definition)),inputTraceSha256,scriptSha256:sha(fs.readFileSync(__filename)),wallSeconds:(Date.now()-started)/1000,measuredSeconds:rows.reduce((n,r)=>n+r.elapsed,0),completeTenMinuteRun:seconds===600&&rows.reduce((n,r)=>n+r.elapsed,0)>=600,physicalDevices:0,gpuMemory:null,temperature:null,loadAverage:{start:loadStart,end:os.loadavg()},host:{platform:os.platform(),arch:os.arch(),cpus:os.cpus().length},scope:'Headless Chromium software Canvas, controlled 60-Hz kinematic input trace through the real renderer, 6 sequential segments. Not a complete gameplay run. 500/1500 stress actors exceed the normal production population. Routing disables HTTP cache. Memory includes measurement buffers and is not unique/GPU/physical-phone memory. Before/after order and shared-computer load prevent attributing changes solely to code.',rows,errors,httpErrors,resourceCancellations:cancellations};
  fs.writeFileSync(path.join(out,'soak.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({completeTenMinuteRun:report.completeTenMinuteRun,measuredSeconds:report.measuredSeconds,rows:rows.length,errors:errors.length,httpErrors:httpErrors.length}));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
