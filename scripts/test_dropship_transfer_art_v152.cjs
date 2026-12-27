// Actual vehicle/boarding/litter/freight renderers; optional immutable Git source.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const out=process.argv[2],base=process.argv[3];assert.ok(out);if(base)assert.match(base,/^[a-f0-9]{7,40}$/);
(async()=>{
 fs.mkdirSync(out,{recursive:true});const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'});
 try{
  const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.route('**/*',r=>{
   const u=new URL(r.request().url()),file=u.pathname.slice(1);
   if(u.origin!=='http://localhost:8176')return r.abort();
   if(!file)return r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><canvas></canvas>'});
   if(!/^(prototype\/[a-z\d_.-]+\.mjs|assets\/[a-z\d_.\/-]+\.(png|webp))$/i.test(file))return r.abort();
   const contentType=file.endsWith('.mjs')?'text/javascript':file.endsWith('.webp')?'image/webp':'image/png';
   return base&&file.startsWith('prototype/')?r.fulfill({contentType,body:execFileSync('git',['show',base+':'+file])}):r.fulfill({contentType,path:file});
  });
  await page.goto('http://localhost:8176/');
  const result=await page.evaluate(async()=>{
   const {beginWorld,boardOrLeave,stepWorld,encodeWorld}=await import('/prototype/world-engine.mjs');
   const {hadley}=await import('/prototype/world-hadley.mjs');
   const {loadVehicleArt,drawVehicle}=await import('/prototype/world-vehicles.mjs');
   const {loadMarineSprites}=await import('/prototype/marine.mjs');
   const {boardingFrame,drawBoarding}=await import('/prototype/world-boarding-art.mjs');
   const {drawDropshipStretcher}=await import('/prototype/world-stretcher-art.mjs');
   const {stretcherAction}=await import('/prototype/world-stretcher.mjs');
   const {carryFreight,useFreight}=await import('/prototype/world-freight.mjs');
   const {dropshipRampFoot,drawDropshipRampLoad,dropshipRampMetrics}=await import('/prototype/world-dropship-ramp.mjs');
   const {transportFrame}=await import('/prototype/world-transport-views.mjs');
   const art=loadVehicleArt(),marine=loadMarineSprites(),crate=new Image();crate.src='/assets/environment/hadley_operations/freightCase.png';
   const images=[];function collect(value){if(value instanceof Image)images.push(value);else if(value&&typeof value==='object')for(const v of Object.values(value))collect(v)}
   collect(art);collect(marine);images.push(crate);await Promise.all(images.filter(im=>im.getAttribute('src')).map(im=>im.decode().catch(()=>{throw Error('Image decode failed: '+im.src)})));
   const world=structuredClone(hadley);world.zones.find(z=>z.id==='lv426').walls=[];
   const camera=()=>({scale:14,x:900,y:400,w:60,h:40}),phases=[.25,.55,.85],samples=[],details=[];
   function fixture(kind,heading){
    const s=beginWorld(world),v=s.vehicles[1];Object.assign(v,{x:1000,y:1000,heading,rampOpen:true});
    for(const other of s.vehicles)if(other!==v)Object.assign(other,{x:850,y:850});
    Object.assign(s.player,dropshipRampFoot(v));
    if(kind==='medical'){
     Object.assign(s.stretcher.sacha,s.player);stretcherAction(world,s,'start','sacha');
     for(let i=0;i<600&&s.stretcher.phase!=='carry';i++)stepWorld(world,s,{},1/60);
     if(s.stretcher.phase!=='carry')throw Error('Litter not ready');
    }
    let tr;boardingFrame(s,camera());
    if(kind==='freight'){
     const l=s.vehicles[2];Object.assign(l,{x:v.x-15*Math.cos(heading),y:v.y-15*Math.sin(heading),heading});s.seat=2;Object.assign(s.player,{x:l.x,y:l.y});
     s.freight.crates[0].state='held';carryFreight(l,s.freight.crates[0]);useFreight(world,s);
    }else{boardOrLeave(world,s);tr=boardingFrame(s,camera())}
    return {s,v,tr,start:s.time,duration:s.dropshipTransfer?.duration??tr?.duration??2.5};
   }
   async function prepare(v){transportFrame(v,art);await Promise.all(Object.values(art.transportViews.dropship).filter(im=>im.getAttribute('src')).map(im=>im.decode()));if(!transportFrame(v,art))throw Error('Hull not ready')}
   function render(f,scale,reduced){
    const canvas=document.createElement('canvas');canvas.width=420;canvas.height=290;const g=canvas.getContext('2d',{willReadFrequently:true});
    g.fillStyle='#243338';g.fillRect(0,0,420,290);g.save();g.translate(210,172);g.scale(scale,scale);g.translate(-f.v.x,-f.v.y);
    const before=encodeWorld(f.s),tr=boardingFrame(f.s,camera(),reduced)||f.tr;
    drawVehicle(g,f.v,art,{time:f.s.time,reduced,beforeHull:()=>{if(tr){drawBoarding(g,tr,marine);drawDropshipStretcher(g,f.s,tr,reduced)}drawDropshipRampLoad(g,f.v,f.s.time,crate,reduced)}});g.restore();
    if(encodeWorld(f.s)!==before)throw Error('Drawing mutated canonical state');
    g.fillStyle='#e3eee4';g.font='13px monospace';g.fillText('siège '+f.s.seat+' · patient '+f.s.stretcher.phase+' · fret '+f.s.freight.crates[0].state,8,18);
    let hash=0;for(const byte of g.getImageData(0,0,420,290).data)hash=Math.imul(hash^byte,16777619);
    return {canvas,hash};
   }
   const plates=[];
   for(const [name,scale,reduced] of [['native',7,false],['zoom',14,false],['reduced',7,true]]){
    const plate=document.createElement('canvas');plate.width=16*420;plate.height=9*290;const ctx=plate.getContext('2d');
    for(const [kindIndex,kind] of ['boarding','medical','freight'].entries())for(let cap=0;cap<16;cap++){
     const f=fixture(kind,cap*Math.PI/8);await prepare(f.v);
     for(const [phaseIndex,phase] of phases.entries()){
      while(f.s.time<f.start+f.duration*phase-1e-8){stepWorld(world,f.s,{},1/60);f.tr=boardingFrame(f.s,camera())||f.tr}
      const a=render(f,scale,reduced),b=render(f,scale,reduced);if(a.hash!==b.hash)throw Error('Pause pixels changed');
      ctx.drawImage(a.canvas,cap*420,(kindIndex*3+phaseIndex)*290);
      if(cap===0&&phaseIndex===1&&!reduced)details.push({file:'transfer-'+kind+'-'+name+'.png',width:420,height:290,png:a.canvas.toDataURL()});
      samples.push({kind,cap,phase,scale,reduced,seat:f.s.seat,patient:f.s.stretcher.phase,freight:f.s.freight.crates[0].state,pending:!!f.s.dropshipTransfer,hash:a.hash,pauseExact:true,saveUnchanged:true});
     }
    }
    plates.push({file:'transfer-'+name+'.png',width:plate.width,height:plate.height,png:plate.toDataURL()});
   }
   return {plates,details,samples,metrics:dropshipRampMetrics(),scene:'Prepared open control area; actual transfer ticks. Real map collision checks run separately.'};
  });
  for(const p of [...result.plates,...result.details]){fs.writeFileSync(path.join(out,p.file),Buffer.from(p.png.split(',')[1],'base64'));delete p.png}
  assert.deepEqual(errors,[]);fs.writeFileSync(path.join(out,'transfer-art.json'),JSON.stringify({browser:browser.version(),base:base||null,...result,errors},null,2)+'\n');
  console.log('PASS 16 headings × 3 subjects × 3 phases × native/zoom/reduced; pause exact, drawing read-only');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
