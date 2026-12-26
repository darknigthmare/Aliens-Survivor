// node scripts/test_loader_art_v145.cjs <folder> [base-commit]
// Two plates show the same states at game scale and a separate inspection zoom.
// Local files are intercepted in Playwright. No server or network is needed.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const target=process.argv[2],base=process.argv[3];
(async()=>{
 fs.mkdirSync(target,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'});
 const errors=[];
 try{
  const page=await browser.newPage();
  page.on('pageerror',error=>errors.push(String(error)));
  await page.route('**/*',route=>{
   const url=new URL(route.request().url()),file=url.pathname.slice(1);
   if(url.origin!=='http://localhost:8176')return route.abort();
   if(!file)return route.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><canvas></canvas>'});
   if(!/^(prototype\/[a-z\d-]+\.mjs|assets\/[a-z\d_\/-]+\.(png|webp))$/i.test(file))return route.abort();
   const body=base&&file.startsWith('prototype/')?execFileSync('git',['show',base+':'+file]):fs.readFileSync(file);
   return route.fulfill({contentType:file.endsWith('.mjs')?'text/javascript':'image/png',body});
  });
  await page.goto('http://localhost:8176/');
  const report=await page.evaluate(async()=>{
   const {drawVehicle,makeVehicle}=await import('/prototype/world-vehicles.mjs');
   const pilot=new Image();pilot.src='/assets/characters/colonial_marine_original/aliens_1986/layers/torso/unarmed.png';await pilot.decode();
   const rows=[['À vide',{}],['Pilote',{occupied:true}],['Appui gauche',{occupied:true,stride:Math.PI/2}],['Appui droit',{occupied:true,stride:-Math.PI/2}],['Caisse',{occupied:true,held:{id:'A'}}],['Bobine',{occupied:true,held:{id:'2'}}],['Prise de charge',{occupied:true,clamp:true,flash:.12}],['Effets réduits',{occupied:true,reduced:true,stride:1.9,flash:.12}]];
   const columns=['E','SE','S','SO','O','NO','N','NE'];
   const plates=[],snapshots=[];
   const cell=document.createElement('canvas');cell.width=cell.height=352;
   const ctx=cell.getContext('2d',{willReadFrequently:true});
   function render(i,j,scale,extra={}){
    const [label,config]=rows[i],v=makeVehicle({x:0,y:0,zone:'lv426',kind:'loader',heading:j*Math.PI/4});
    const op={...config,...extra,pilot};v.stride=op.stride??0;v.flash=op.flash??0;delete op.stride;delete op.flash;
    const saved=JSON.stringify(v);
    ctx.reset();ctx.translate(176,176);ctx.scale(scale,scale);drawVehicle(ctx,v,{},op);
    if(JSON.stringify(v)!==saved)throw Error('Vehicle modified by renderer');
    let margin=176,painted=0,hash=0,warm=0;
    const pixels=ctx.getImageData(0,0,352,352).data;
    for(let k=3;k<pixels.length;k+=4)if(pixels[k]){
      const x=(k>>2)%352,y=Math.floor(k/1408);painted++;
      margin=Math.min(margin,x,y,351-x,351-y);hash=Math.imul(hash^pixels[k-3]^pixels[k-2]<<8^pixels[k-1]<<16^k,16777619);
      const mx=(x-176)/scale,my=Math.abs((y-176)/scale);
      if(j===0&&mx>.3&&mx<.95&&my>.32&&my<.58&&pixels[k-3]>pixels[k-2]*1.12&&pixels[k-2]>pixels[k-1]*1.1)warm++;
    }
    return {label,heading:j,scale,margin,painted,hash,warm};
   }
   for(const [name,scale] of [['game',16],['detail',60]]){
    const board=document.querySelector('canvas'),g=board.getContext('2d');
    const left=184,w=name==='game'?146:220,h=w+1,top=96;
    board.width=left+8*w+16;board.height=top+8*h+20;
    g.fillStyle='#0a1418';g.fillRect(0,0,board.width,board.height);g.fillStyle='#e3eee8';g.font='bold 24px sans-serif';
    g.fillText('Power Loader · patins, harnais et manutention',24,35);g.font='13px monospace';g.fillStyle='#b9daca';
    g.fillText(name==='game'?'Échelle de jeu · 16 pixels par mètre':'Zoom de contrôle · 36 pixels par mètre',24,60);
    g.textAlign='center';columns.forEach((s,j)=>g.fillText(s,left+(j+.5)*w,83));
    rows.forEach(([label],i)=>{
     g.textAlign='left';g.font='bold 17px sans-serif';g.fillStyle='#d3e6df';g.fillText(label,15,top+(i+.5)*h);g.font='12px monospace';
     for(let j=0;j<8;j++){
      const r=render(i,j,scale);snapshots.push(r);
      g.fillStyle='#263437';g.fillRect(left+j*w+1,top+i*h+1,w-2,h-2);
      // Native pixels at game scale. Keep the whole load and both arms in the inspection view.
      const size=name==='game'?146:352,factor=name==='game'?1:.6;
      g.drawImage(cell,176-size/2,176-size/2,size,size,left+j*w+(w-size*factor)/2,top+i*h+(h-size*factor)/2,size*factor,size*factor);
     }
    });
    plates.push({name,png:board.toDataURL()});
   }
   const reduced=[];
   for(let j=0;j<8;j++){
    const a=render(7,j,60,{stride:-1.6,flash:0});
    const b=render(7,j,60,{stride:1.6,flash:.18});
    reduced.push(a.hash===b.hash);
   }
   return {snapshots,reduced,plates};
  });
  for(const s of report.snapshots){assert.ok(s.margin>=12,s.label+' clipped');assert.ok(s.painted>100,s.label+' empty');}
  assert.ok(report.reduced.every(Boolean));
  const moving=report.snapshots.filter(s=>s.scale===60&&s.heading===0&&['Appui gauche','Appui droit'].includes(s.label));
  assert.notEqual(moving[0].hash,moving[1].hash);
  assert.deepEqual(errors,[]);
  for(const {name,png} of report.plates)fs.writeFileSync(path.join(target,'loader-'+name+'.png'),Buffer.from(png.split(',')[1],'base64'));
  delete report.plates;report.errors=errors;report.browser=browser.version();report.baseline=base||null;
  fs.writeFileSync(path.join(target,'loader-art.json'),JSON.stringify(report,null,2)+'\n');
  console.log('PASS',report.snapshots.length,'frames, 8 reduced-motion pairs',moving.map(s=>s.warm));
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1;});
