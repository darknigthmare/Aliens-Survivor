// node scripts/test_civilian_interactions_v150.cjs <capture-prefix> <baseline>
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const prefix=process.argv[2],base=process.argv[3];assert.ok(prefix);assert.match(base,/^[a-f0-9]{7,40}$/);
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'}),reports=[],errors=[];
 try{
  for(const phase of ['before','after']){
   const folder=prefix+'-'+phase;fs.mkdirSync(folder,{recursive:true});
   const context=await browser.newContext(),page=await context.newPage(),modules=new Map();page.on('pageerror',e=>errors.push(String(e)));
   await page.addInitScript(()=>{window.imageQueue=[];window.Image=class extends Image{constructor(...a){super(...a);window.imageQueue.push(this)}}});
   await page.route('**/*',r=>{
    const u=new URL(r.request().url()),file=u.pathname.slice(1);if(u.origin!=='http://localhost:8176')return r.abort();
    if(!file)return r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><canvas></canvas>'});
    if(!/^(prototype\/[a-z\d_.\/-]+\.mjs|assets\/[a-z\d_.\/-]+\.(png|webp))$/i.test(file))return r.abort();
    if(phase==='before'&&file.startsWith('prototype/')){if(!modules.has(file))modules.set(file,execFileSync('git',['show',base+':'+file]));return r.fulfill({contentType:'text/javascript',body:modules.get(file)})}
    return r.fulfill({path:file,contentType:file.endsWith('.mjs')?'text/javascript':file.endsWith('.webp')?'image/webp':'image/png'});
   });
   await page.goto('http://localhost:8176/');
   const result=await page.evaluate(async phase=>{
    const {drawMarine,loadMarineSprites}=await import('/prototype/marine.mjs');
    const cues=phase==='after'?await import('/prototype/civilian-actions.mjs'):null,art=phase==='after'?await import('/prototype/civilian-interactions.mjs'):null;
    const sprites=loadMarineSprites();await Promise.all(window.imageQueue.splice(0).filter(im=>im.src).map(im=>im.decode()));
    const board=document.querySelector('canvas'),g=board.getContext('2d'),cell=document.createElement('canvas'),warm=document.createElement('canvas').getContext('2d');
    cell.width=178;cell.height=214;const cg=cell.getContext('2d',{willReadFrequently:true});warm.translate(100,75);
    const costumes=['nostromo_dallas','nostromo_brett','nostromo_parker','nostromo_lambert'],labels=['Dallas','Brett','Parker','Lambert'],actions=['door','pickup','protect'],times=[0,5,11,18,26,34,41];
    const plates={},rows=[];let peakBytes=0,peakImages=0;
    const make=(costume,cap,kind,age)=>{
     const heading=cap*Math.PI/4,run={tick:10,state:'run',crewId:'marine',costumeId:costume,weaponId:costume==='nostromo_brett'?'weapon_cattle_prod':'weapon_nostromo_incinerator',enemies:[],p:{x:0,y:0,r:11,marineStride:0,marineHeading:heading,marineTravelHeading:heading,marineLastStep:-1,marineLastShot:-1,cooldown:0,reload:0,invuln:0}};
     if(cues&&!cues.recordCivilianInteraction(run,kind,{x:Math.cos(heading)*20,y:Math.sin(heading)*20}))throw Error('Missing interaction cue');run.tick+=age;return run;
    };
    async function decoded(run){for(let round=0;round<4;round++){
     drawMarine(warm,run,sprites);const images=window.imageQueue.splice(0).filter(im=>im.getAttribute('src'));if(!images.length)break;await Promise.all(images.map(im=>im.decode()));
    }
     if(art){const action=cues.civilianAction(run);if(action&&!art.drawCivilianInteraction(warm,run,run.costumeId))throw Error('Atlas not ready');const m=art.civilianInteractionMetrics();peakBytes=Math.max(peakBytes,m.estimatedPixelBytes);peakImages=Math.max(peakImages,m.images);if(m.images>12||m.estimatedPixelBytes>16*1024*1024)throw Error('Unbounded interaction cache')}
    }
    function paint(run){cg.fillStyle='#213437';cg.fillRect(0,0,178,214);const before=JSON.stringify(run);
     for(const [dy,zoom] of [[90,3],[190,1]]){cg.save();cg.translate(89,dy);cg.scale(zoom,zoom);drawMarine(cg,run,sprites);cg.restore()}
     if(JSON.stringify(run)!==before)throw Error('Interaction renderer mutated simulation');
     const pixels=cg.getImageData(0,0,178,214).data;let hash=0;for(let i=0;i<pixels.length;i++)hash=Math.imul(hash^pixels[i],16777619);return hash;
    }
    for(let costumeIndex=0;costumeIndex<4;costumeIndex++)for(const kind of actions){
     const costume=costumes[costumeIndex];board.width=1624;board.height=1632;g.fillStyle='#0a171a';g.fillRect(0,0,board.width,board.height);g.fillStyle='#b9e3ce';g.font='600 14px monospace';g.fillText('SURVIE / CIVILS F79 / V1.50',24,28);g.fillStyle='#e3ece7';g.font='600 26px system-ui';g.fillText(labels[costumeIndex]+' · '+({door:'Commande portative ORI',pickup:'Prise de cartouche ORI',protect:'Protection de la tête'})[kind],24,64);
     g.font='13px monospace';g.textAlign='center';['E','SE','S','SO','O','NO','N','NE'].forEach((label,i)=>g.fillText(label,168+(i+.5)*180,96));
     for(let frame=0;frame<7;frame++)for(let cap=0;cap<8;cap++){
      const run=make(costume,cap,kind,times[frame]);await decoded(run);const hash=paint(run);g.drawImage(cell,169+cap*180,113+frame*216);
      if(!cap){g.textAlign='left';g.fillStyle='#d8e6de';g.font='600 14px system-ui';g.fillText('Geste '+(frame+1)+' / 7',18,180+frame*216);g.font='12px monospace';g.fillText(times[frame]+' t · ×3 / natif',18,200+frame*216)}
      rows.push({costume,kind,cap,frame,hash});
     }
     plates[costume+'-'+kind]=board.toDataURL();
    }
    const interrupts=[],pause=[];
    for(const kind of actions){
     const run=make('nostromo_dallas',0,kind,18);await decoded(run);run.paused=true;const first=paint(run);if(first!==paint(run))throw Error('Paused gesture drifted');pause.push(kind);
     for(const interruption of ['walk','fire']){
      const one=make('nostromo_dallas',0,kind,18);
      if(interruption==='walk'){one.p.marineLastStep=one.tick;one.p.marineStride=10;one.p.marineTravelHeading=Math.PI/2}else{one.p.marineLastShot=one.tick;one.p.cooldown=100}
      await decoded(one);if(cues&&cues.civilianAction(one))throw Error('Gesture survived '+interruption);interrupts.push({kind,interruption,hash:paint(one)});
     }
    }
    const timings=[],bench=make('nostromo_dallas',0,'door',18);await decoded(bench);
    for(let n=0;n<100;n++){const start=performance.now();for(let i=0;i<10;i++)drawMarine(warm,bench,sprites);timings.push((performance.now()-start)/10)}timings.sort((a,b)=>a-b);
    const metrics=art?.civilianInteractionMetrics();if(art){art.clearCivilianInteractions();if(art.civilianInteractionMetrics().images!==0)throw Error('Cache did not clear')}
    return {plates,rows,interrupts,pause,peakBytes,peakImages,metrics,benchmark:{repaints:1000,medianMs:timings[50],p95Ms:timings[95],scope:'Warm cached one-actor CPU draw calls, laboratory Chromium; no physical FPS/GPU/thermal claim.'}};
   },phase);
   assert.equal(result.rows.length,672);assert.equal(result.interrupts.length,6);assert.equal(result.pause.length,3);
   for(const [name,png] of Object.entries(result.plates))fs.writeFileSync(path.join(folder,name+'.png'),Buffer.from(png.split(',')[1],'base64'));
   const {plates,...report}=result;reports.push({phase,...report});await context.close();
  }
  assert.equal(reports[1].rows.filter((r,i)=>r.hash!==reports[0].rows[i].hash).length,672);
  assert.deepEqual(reports[1].interrupts,reports[0].interrupts);assert.deepEqual(errors,[]);
  fs.writeFileSync(prefix+'-render.json',JSON.stringify({browser:browser.version(),base,reports,errors,scope:'Original full-body interaction images, four cosmetic outfits, 8 headings, 7 stages; portable controller/cartridge original game props; no absolute 1:1 artistic approval.'},null,2)+'\n');
  console.log('PASS672 paired cases, 6 movement/fire interruptions, pause, bounded cache');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1;});
