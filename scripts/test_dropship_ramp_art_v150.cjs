// node scripts/test_dropship_ramp_art_v150.cjs <output> [baseline-commit]
// Paired sixteen-cap and temporal plates from the actual vehicle renderer.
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
   if(!/^(prototype\/[a-z\d-]+\.mjs|assets\/[a-z\d_\/-]+\.(png|webp))$/i.test(file))return r.abort();
   const contentType=file.endsWith('.mjs')?'text/javascript':file.endsWith('.webp')?'image/webp':'image/png';
   return base&&file.startsWith('prototype/')?r.fulfill({contentType,body:execFileSync('git',['show',base+':'+file])}):r.fulfill({contentType,path:file});
  });
  await page.goto('http://localhost:8176/');
  const result=await page.evaluate(async legacy=>{
   const {makeVehicle,loadVehicleArt,drawVehicle}=await import('/prototype/world-vehicles.mjs');
   const {transportFrame,transportViewCacheInfo}=await import('/prototype/world-transport-views.mjs');
   const rig=legacy?null:await import('/prototype/world-dropship-ramp.mjs');
   const art=loadVehicleArt();await Promise.all([art.apc,art.dropship].map(im=>im.decode()));
   const canvas=document.querySelector('canvas'),g=canvas.getContext('2d'),plates=[];
   const phases=[['Fermée',false,false,0,false],['Portes',false,true,.22,false],['Déploiement',false,true,.45,false],['Ouverte',true,true,0,false],['Rétraction',true,false,.26,false],['Fermeture',true,false,.48,false],['En vol',false,false,0,true]];
   async function prepare(v){transportFrame(v,art);await Promise.all(Object.values(art.transportViews.dropship).filter(im=>im.getAttribute('src')).map(im=>im.decode()));if(!transportFrame(v,art))throw Error('Missing decoded hull')}
   function render(v,scale,time,reduced,width,height){
    const tile=document.createElement('canvas');tile.width=width;tile.height=height;
    const c=tile.getContext('2d',{willReadFrequently:true});c.fillStyle='#253438';c.fillRect(0,0,width,height);
    c.translate(width/2,height/2);c.scale(scale,scale);c.translate(-v.x,-v.y);
    const before=JSON.stringify(v);drawVehicle(c,v,art,{time,reduced});if(before!==JSON.stringify(v))throw Error('Vehicle fields changed during drawing');
    let hash=0;for(const byte of c.getImageData(0,0,width,height).data)hash=Math.imul(hash^byte,16777619);
    return {tile,hash,state:rig?.dropshipRampMetrics().lastDraw};
   }
   for(const detail of [false,true]){
    const cw=detail?320:220,ch=detail?280:180,left=170,top=100;
    canvas.width=left+16*cw+20;canvas.height=top+7*ch+30;g.fillStyle='#0b1518';g.fillRect(0,0,canvas.width,canvas.height);
    g.fillStyle='#d5e5da';g.font='600 25px system-ui';g.fillText(detail?'Cheyenne · portes, accès et rampe':'Cheyenne · rampe à l’échelle du jeu',22,34);
    g.font='13px monospace';g.fillText('16 caps · portes et passerelle liées au même booléen rampOpen · caméra fixe 55° · cadrages identiques avant/après',22,61);
    g.textAlign='center';for(let cap=0;cap<16;cap++)g.fillText(cap*22.5+'°',left+(cap+.5)*cw,85);
    const samples=[];
    for(let row=0;row<phases.length;row++)for(let cap=0;cap<16;cap++){
     const [label,start,open,elapsed,airborne]=phases[row],v=makeVehicle({kind:'dropship',x:0,y:0,zone:'lv426',heading:cap*Math.PI/8});v.rampOpen=start;v.airborne=airborne;
     await prepare(v);render(v,1,10,false,1,1);
     if(start!==open){v.rampOpen=open;render(v,1,10,false,1,1)}
     const scale=detail?9.4:(airborne?2.7:7),frame=render(v,scale,10+elapsed,false,cw-2,ch-2),paused=render(v,scale,10+elapsed,false,cw-2,ch-2);
     if(frame.hash!==paused.hash)throw Error('Paused pixels changed');
     g.drawImage(frame.tile,left+cap*cw+1,top+row*ch+1);
     if(cap===0){g.textAlign='left';g.fillStyle='#d5e5da';g.font='600 15px system-ui';g.fillText(label,18,top+(row+.5)*ch);g.font='12px monospace';g.fillText(scale+' px/m',18,top+(row+.5)*ch+23)}
     samples.push({label,heading:cap,startOpen:start,rampOpen:open,airborne,elapsed,scale,hash:frame.hash,state:frame.state,pausedPixelsEqual:true,saveFieldsUnchanged:true});
    }
    plates.push({file:detail?'ramp-detail.png':'ramp-native.png',width:canvas.width,height:canvas.height,samples,png:canvas.toDataURL()});
   }
   // A reduced-effects strip proves canonical static contacts and stowed gear.
   canvas.width=2100;canvas.height=540;g.fillStyle='#0b1518';g.fillRect(0,0,canvas.width,canvas.height);g.fillStyle='#d5e5da';g.font='600 25px system-ui';g.fillText('Cheyenne · rampe ouverte et fermeture en vol',22,35);
   const reduced=[];
   for(let i=0;i<8;i++){
    const v=makeVehicle({kind:'dropship',x:0,y:0,zone:'lv426',heading:(i%4)*Math.PI/2});v.airborne=i>=4;v.rampOpen=i<4;
    await prepare(v);const frame=render(v,8.5,20,true,260,440),again=render(v,8.5,21,true,260,440);
    if(frame.hash!==again.hash)throw Error('Reduced effects moved');
    g.drawImage(frame.tile,i*262,75);reduced.push({heading:v.heading,airborne:v.airborne,hash:frame.hash,state:frame.state,static:true});
   }
   plates.push({file:'ramp-reduced.png',width:canvas.width,height:canvas.height,samples:reduced,png:canvas.toDataURL()});
   const cache=transportViewCacheInfo(art),gearCache=rig?.dropshipRampMetrics();if(cache.dropship>4||gearCache?.meshCount>48)throw Error('Cache limit exceeded');
   return {plates,cache,gearCache,legacy};
  },!!base);
  for(const p of result.plates){fs.writeFileSync(path.join(out,p.file),Buffer.from(p.png.split(',')[1],'base64'));delete p.png}
  assert.deepEqual(errors,[]);fs.writeFileSync(path.join(out,'ramp-art.json'),JSON.stringify({browser:browser.version(),base:base||null,...result,errors},null,2)+'\n');
  console.log('PASS 16 caps × 7 ramp phases × 2 scales, 8 reduced poses; pause pixels, canonical save and bounded geometry cache');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
