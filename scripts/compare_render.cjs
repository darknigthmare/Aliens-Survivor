// A/B comparison of complete game builds; debug timing instrumentation must match.
// BEFORE_URL=http://127.0.0.1:8767 AFTER_URL=http://127.0.0.1:8765 CHROMIUM_PATH=/usr/bin/chromium node scripts/compare_render.cjs
const {chromium}=require('playwright');
const os=require('node:os'),fs=require('node:fs');
const origins={before:process.env.BEFORE_URL||'http://127.0.0.1:8767',after:process.env.AFTER_URL||'http://127.0.0.1:8765'};
const counts=(process.env.COUNTS||'100,260,500,1500').split(',').map(Number);
const warmup=Number(process.env.WARMUP_MS||2000),duration=Number(process.env.SAMPLE_MS||4000),rounds=Number(process.env.ROUNDS||2);
const stats=values=>{if(!values.length)return null;const sorted=[...values].sort((a,b)=>a-b);return{mean:values.reduce((a,b)=>a+b,0)/values.length,p95:sorted[Math.min(sorted.length-1,Math.floor(sorted.length*.95))],max:sorted.at(-1)};};
const metrics=rows=>Object.fromEntries(rows.map(x=>[x.name,x.value]));
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true}),rows=[];
 try {
  async function measure(variant,count,movement,repeat){
   const context=await browser.newContext({viewport:{width:1280,height:900},deviceScaleFactor:1}),page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))errors.push(r.status()+' '+r.url());});
   page.on('requestfailed',r=>errors.push('requestfailed '+r.url()+' '+r.failure()?.errorText));
   const cdp=await context.newCDPSession(page);await cdp.send('Performance.enable');
   await page.goto(origins[variant]+`/prototype/index.html?densite=${count}&franchise=1`);await page.waitForFunction(()=>window.densityBench?.workFrames?.length>5);await page.waitForLoadState('networkidle');await page.waitForTimeout(warmup);
   const initial=await page.evaluate(()=>{const b=window.densityBench,o={tick:b.workFrames.at(-1).tick,terrain:b.terrain?{...b.terrain}:null,canvas:{width:document.querySelector('#game').width,height:document.querySelector('#game').height},placed:b.count};b.frames.length=b.workFrames.length=0;return o;});
   const start=metrics((await cdp.send('Performance.getMetrics')).metrics),begin=performance.now();
   if(movement){
    const directions=[['ArrowRight','ArrowDown'],['ArrowLeft','ArrowDown'],['ArrowLeft','ArrowUp'],['ArrowRight','ArrowUp']];let held=[];let i=0;
    while(performance.now()-begin<duration){const next=directions[i++%4];for(const k of held)if(!next.includes(k))await page.keyboard.up(k);for(const k of next)if(!held.includes(k))await page.keyboard.down(k);held=next;await page.waitForTimeout(Math.min(350,Math.max(1,duration-(performance.now()-begin))));}
    for(const k of held)await page.keyboard.up(k);
   }else await page.waitForTimeout(duration);
   const elapsedMs=performance.now()-begin,end=metrics((await cdp.send('Performance.getMetrics')).metrics);
   const samples=await page.evaluate(()=>({frames:[...window.densityBench.frames],work:[...window.densityBench.workFrames],terrain:window.densityBench.terrain?{...window.densityBench.terrain}:null}));
   if(!samples.frames.length||!samples.work.length)throw Error('Missing sampled frames');if(samples.work.at(-1).tick<=initial.tick)throw Error('Invalid benchmark: simulation did not advance');if(errors.length)throw Error(errors.join('\n')); 
   const frame=stats(samples.frames),delta=(key)=>Math.max(0,(end[key]||0)-(start[key]||0))*1000;
   const row={variant,requested:count,placed:initial.placed,movement:movement?'alternating diagonal inputs':'stationary',repeat,elapsedMs,frameCount:samples.frames.length,fps:1000/frame.mean,frameMs:frame,simulationSubmitMs:stats(samples.work.map(x=>x.simulationMs)),renderSubmitMs:stats(samples.work.map(x=>x.renderMs)),steps:samples.work.reduce((a,x)=>a+x.steps,0),tickStart:initial.tick,tickEnd:samples.work.at(-1).tick,enemies:{start:samples.work[0].enemies,end:samples.work.at(-1).enemies,min:Math.min(...samples.work.map(x=>x.enemies)),max:Math.max(...samples.work.map(x=>x.enemies))},cdp:{taskMs:delta('TaskDuration'),scriptMs:delta('ScriptDuration'),heapStartBytes:start.JSHeapUsedSize,heapEndBytes:end.JSHeapUsedSize},canvas:initial.canvas,terrain:samples.terrain?Object.fromEntries(Object.keys(samples.terrain).map(k=>[k,k==='bytes'?samples.terrain[k]:samples.terrain[k]-(initial.terrain?.[k]||0)])):null,errors};
   rows.push(row);await context.close();
  }
  for(const count of counts)for(let round=0;round<rounds;round++)for(const variant of round%2?['after','before']:['before','after'])await measure(variant,count,false,round+1);
  for(let round=0;round<rounds;round++)for(const variant of round%2?['after','before']:['before','after'])await measure(variant,500,true,round+1);
  let quota=null;try{quota=fs.readFileSync('/sys/fs/cgroup/cpu.max','utf8').trim();}catch{}
  console.log(JSON.stringify({version:'1.32',browser:browser.version(),viewport:'1280x900 DPR1',cpus:os.cpus().length,availableParallelism:os.availableParallelism(),cpuQuota:quota,cpuModel:os.cpus()[0]?.model,warmupMs:warmup,sampleMs:duration,rounds,scope:'headless Cloud A/B in alternating order; identical debug counters, RAF plus JS command submission and CDP metrics; no GPU/flush cost claimed',limits:['Shared Cloud machine, not reference hardware or human playtest.','RenderSubmitMs measures JS command submission and may defer raster work.','Diagonal key input is measured separately; it is not guaranteed uninterrupted camera travel.','Before is commit f9034ce (v1.31), using its existing live density scene and debug counters; After contains the integrated v1.32 gameplay. New mechanics may change combat interactions; no per-system gain is isolated.'],rows},null,2));
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
