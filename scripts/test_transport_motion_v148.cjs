// node scripts/test_transport_motion_v148.cjs <output> [base-commit]
// Render the same caps and travel sequence through drawVehicle before/after.
// No server, original photograph or GPU-memory claim is involved.
const {chromium}=require('playwright');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const target=process.argv[2],base=process.argv[3];
assert.ok(target);if(base)assert.match(base,/^[a-f0-9]{7,40}$/);
(async()=>{
 fs.mkdirSync(target,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'});
 try{
  const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.route('**/*',r=>{
   const url=new URL(r.request().url()),file=url.pathname.slice(1);
   if(url.origin!=='http://localhost:8176')return r.abort();
   if(!file)return r.fulfill({contentType:'text/html',body:'<!doctype html><canvas></canvas>'});
   if(!/^(prototype\/[a-z\d-]+\.mjs|assets\/[a-z\d_\/-]+\.(png|webp))$/i.test(file))return r.abort();
   const contentType=file.endsWith('.mjs')?'text/javascript':file.endsWith('.png')?'image/png':'image/webp';
   if(base&&file.startsWith('prototype/'))return r.fulfill({contentType,body:execFileSync('git',['show',base+':'+file])});
   return r.fulfill({contentType,path:file});
  });
  await page.goto('http://localhost:8176/');
  const result=await page.evaluate(async legacy=>{
   const {drawVehicle,loadVehicleArt,makeVehicle}=await import('/prototype/world-vehicles.mjs');
   const transport=await import('/prototype/world-transport-views.mjs');
   const running=legacy?null:await import('/prototype/world-apc-running.mjs');
   const art=loadVehicleArt();await Promise.all([art.apc,art.dropship].map(im=>im.decode()));
   async function prepare(v){
    transport.transportFrame(v,art);
    await Promise.all(Object.values(art.transportViews[v.kind]).filter(im=>im.getAttribute('src')).map(im=>im.decode()));
    if(!transport.transportFrame(v,art))throw Error('Missing ready heading');
   }
   const canvas=document.querySelector('canvas'),g=canvas.getContext('2d',{willReadFrequently:true}),plates=[];
   function background(width,height,title,subtitle){
    canvas.width=width;canvas.height=height;g.fillStyle='#0b1518';g.fillRect(0,0,width,height);
    g.fillStyle='#d5e5da';g.font='600 25px system-ui';g.fillText(title,24,34);
    g.font='13px monospace';g.fillStyle='#a5c1b6';g.fillText(subtitle,24,61);
   }
   function draw(v,scale,x,y,width,height,operation){
    // A fixed local raster origin makes exact pause hashes independent of the
    // column's global transform and its floating-point translation rounding.
    const tile=document.createElement('canvas');tile.width=width;tile.height=height;
    const cell=tile.getContext('2d',{willReadFrequently:true});
    cell.fillStyle='#0b1518';cell.fillRect(0,0,width,height);
    cell.fillStyle='#253438';cell.fillRect(1,1,width-2,height-2);
    const saved=JSON.stringify(v);
    cell.save();cell.beginPath();cell.rect(2,2,width-4,height-4);cell.clip();
    cell.translate(width/2,height/2);cell.scale(scale,scale);cell.translate(-v.x,-v.y);
    drawVehicle(cell,v,art,operation);cell.restore();g.drawImage(tile,x,y);
    if(saved!==JSON.stringify(v))throw Error('Vehicle save fields mutated');
    const bytes=cell.getImageData(2,2,width-4,height-4).data;let hash=0;
    for(let i=0;i<bytes.length;i++)hash=Math.imul(hash^bytes[i],16777619);
    return hash;
   }
   for(const detail of [false,true]){
    const cw=detail?330:220,ch=detail?330:190,left=170,top=100;
    background(left+16*cw+20,top+4*ch+28,detail?'Transports · contrôle du volume et des roues':'Transports · échelles natives du jeu','16 caps · 22,5° par colonne · caméra fixe 55° · même cadrage avant/après');
    const rows=[['APC','apc',false,false],['APC · tir','apc',false,true],['Cheyenne · posé','dropship',false,false],['Cheyenne · vol','dropship',true,false]],samples=[];
    g.textAlign='center';g.fillStyle='#d5e5da';g.font='12px monospace';
    for(let i=0;i<16;i++)g.fillText(i*22.5+'°',left+(i+.5)*cw,85);
    for(const [j,[label,kind,airborne,fire]] of rows.entries())for(let i=0;i<16;i++){
     const v=makeVehicle({kind,x:0,y:0,zone:'lv426',heading:i*Math.PI/8});v.airborne=airborne;v.flash=fire?.095:0;
     await prepare(v);
     const scale=detail?(kind==='apc'?26:9.4):(airborne?2.7:7);
     const hash=draw(v,scale,left+i*cw,top+j*ch,cw,ch,{time:37,reduced:true});
     if(i===0){g.textAlign='left';g.fillStyle='#d5e5da';g.font='600 15px system-ui';g.fillText(label,18,top+(j+.5)*ch);g.font='12px monospace';g.fillText(scale+' px/m',18,top+(j+.5)*ch+23)}
     samples.push({kind,airborne,fire,heading:i,scale,hash,unchanged:true});
    }
    plates.push({file:detail?'transports-detail.png':'transports-native.png',width:canvas.width,height:canvas.height,samples,png:canvas.toDataURL()});
   }
   const labels=['Arrêt','Avance 0,60 m','Avance 1,20 m','Recul 0,30 m','Recul 0,60 m','Frein posé','Pause A','Pause B'];
   const stages=[{d:0,n:1,s:0},{d:.05,n:12,s:3},{d:.05,n:12,s:3},{d:-.025,n:12,s:-1.5},{d:-.025,n:12,s:-1.5},{d:0,n:90,s:0},{d:0,n:0,s:0},{d:0,n:0,s:0}];
   const cw=350,ch=330,left=190,top=110;
   background(left+8*cw+20,top+2*ch+30,'APC · déplacement réel, freinage et pause','Rotation des pneus liée à la distance signée · suspension de présentation · aucun champ de sauvegarde ajouté');
   const motion=[];
   for(let row=0;row<2;row++){
    const v=makeVehicle({kind:'apc',x:20,y:14,zone:'lv426',heading:0}),scale=row?26:7;let time=0;
    await prepare(v);
    draw(v,scale,left,top+row*ch,cw,ch,{time,reduced:false});
    for(let col=0;col<stages.length;col++){
     const stage=stages[col];
     for(let step=0;step<stage.n;step++){
      v.x+=stage.d;v.speed=stage.s;time+=1/60;
      // Exercise exactly the engine drawing hook for each simulation position.
      g.save();g.beginPath();g.rect(-10,-10,1,1);g.clip();drawVehicle(g,v,art,{time,reduced:false});g.restore();
     }
     const hash=draw(v,scale,left+col*cw,top+row*ch,cw,ch,{time,reduced:false});
     const state=running?.apcRunningState(v,{time,reduced:false});
     motion.push({row,col,label:labels[col],x:v.x,time,scale,hash,state});
     if(row===0){g.fillStyle='#d5e5da';g.font='13px monospace';g.textAlign='center';g.fillText(labels[col],left+(col+.5)*cw,91)}
    }
    g.fillStyle='#d5e5da';g.textAlign='left';g.font='15px monospace';g.fillText(scale+' px/m',22,top+(row+.5)*ch);
   }
   for(let row=0;row<2;row++){
    const samples=motion.filter(r=>r.row===row);
    if(samples[6].hash!==samples[7].hash)throw Error('Paused image changed');
    if(!legacy){
     if(!(samples[2].state.phase>samples[1].state.phase&&samples[3].state.phase<samples[2].state.phase))throw Error('Travel or reverse phase incorrect');
     if(Math.abs(samples[5].state.heave)>1e-5)throw Error('Chassis did not settle after braking');
     if(samples[4].state.phase!==samples[7].state.phase)throw Error('Stationary tire rotated');
    }
   }
   plates.push({file:'transports-motion.png',width:canvas.width,height:canvas.height,samples:motion,png:canvas.toDataURL()});
   const caches=legacy?null:{views:transport.transportViewCacheInfo(art),wheels:running.apcWheelCacheInfo()};
   if(caches&&(caches.views.apc>4||caches.views.dropship>4||caches.wheels.entries>64))throw Error('Cache limit exceeded');
   return {plates,caches,legacy};
  },!!base);
  for(const plate of result.plates){fs.writeFileSync(path.join(target,plate.file),Buffer.from(plate.png.split(',')[1],'base64'));delete plate.png}
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(target,'transports.json'),JSON.stringify({browser:browser.version(),base:base||null,...result,errors},null,2));
  console.log('PASS',result.plates.map(p=>p.samples.length).join('+'),'paired heading/motion samples; pause, save-state and cache limits checked');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
