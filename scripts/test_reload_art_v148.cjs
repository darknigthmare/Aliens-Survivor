// node scripts/test_reload_art_v148.cjs <output> [baseline-commit]
// Paired reload contacts from the actual renderer, at inspection and native scale.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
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
  if(!/^(prototype\/[a-z\d_.\/-]+\.(mjs|html|css|json|svg)|assets\/[a-z\d_.\/-]+\.(png|webp|wav|svg))$/i.test(file))return r.abort();
  const contentType=({'.mjs':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.wav':'audio/wav','.svg':'image/svg+xml'})[path.extname(file)];
  return base&&file.startsWith('prototype/')?r.fulfill({contentType,body:execFileSync('git',['show',base+':'+file])}):r.fulfill({path:file,contentType});
 });
 await page.goto('http://localhost:8176/');
 const reports=[];
 for(const [zoom,directions] of [[3.5,false],[1,false],[2.2,true]]){
 const {png,...data}=await page.evaluate(async({zoom,base,directions})=>{
  const {create,WEAPON_DEFS,reloadTicks}=await import('/prototype/core.mjs');
  const {drawMarine,loadMarineSprites}=await import('/prototype/marine.mjs');
  const rig=base?null:await import('/prototype/marine-reload-rig.mjs');
  const sprites=loadMarineSprites();await Promise.all([...Object.values(sprites.legs),...Object.values(sprites.torso),...Object.values(sprites.crew)].map(im=>im.decode()));
  const canvas=document.querySelector('canvas'),g=canvas.getContext('2d',{willReadFrequently:true});canvas.width=1910;canvas.height=directions?1410:990;
  g.fillStyle='#0c191c';g.fillRect(0,0,canvas.width,canvas.height);g.fillStyle='#b9dfcd';g.font='600 14px monospace';g.fillText('SURVIVOR  /  MAINS ET CHARGEURS  /  V1.48',24,28);
  g.fillStyle='#e7eee8';g.font='600 28px system-ui';g.fillText(directions?'Les gestes dans huit directions':zoom===1?'Rechargements à la taille du jeu':'Prise, extraction, insertion et retour à la visée',24,64);
  const phases=directions?Array(8).fill(0):[0,.12,.24,.4,.52,.64,.78,.9,.99],names=directions?['E','SE','S','SO','O','NO','N','NE']:['Départ','Prise','Extraction','Dégagement','Réserve','Retour','Insertion','Verrou','Visée'];
  const records=[],left=220,w=185,h=210,top=112;
  g.textAlign='center';g.fillStyle='#b7d3c8';g.font='13px monospace';names.forEach((s,i)=>g.fillText(s,left+(i+.5)*w,98));
  const cases=[['Betty','weapon_auriga_pistol','annalee_call','mission_survival_f97'],['Covenant','weapon_covenant_rifle','walter','mission_survival_c17']];
  for(let row=0;row<(directions?6:4);row++){
   const [label,weapon,crew,mission]=cases[directions?Math.floor(row/3):row%2],reduced=!directions&&row>=2,y=top+row*h;
   g.textAlign='left';g.fillStyle='#e4eee6';g.font='600 17px system-ui';g.fillText(label,24,y+80);g.font='13px monospace';g.fillText(directions?['Extraction','Retour','Visée'][row%3]:reduced?'Effets réduits':'Standard',24,y+102);g.fillText('× '+zoom,24,y+124);
   for(let i=0;i<phases.length;i++){
    const x=left+i*w;g.fillStyle='#213437';g.fillRect(x+1,y+1,w-2,h-2);
    const progress=directions?[.24,.64,.99][row%3]:phases[i],heading=directions?i*Math.PI/4:0;
    const run=create(148,weapon,mission,crew);run.tick=100;run.p.x=run.p.y=0;run.p.marineLastShot=-1;run.p.marineHeading=run.p.marineTravelHeading=heading;run.p.reload=Math.max(1,reloadTicks(run,WEAPON_DEFS[weapon])*(1-progress));
    const before=JSON.stringify(run);g.save();g.beginPath();g.rect(x+1,y+1,w-2,h-2);g.clip();g.translate(x+72,y+94);g.scale(zoom,zoom);drawMarine(g,run,sprites,reduced);g.restore();
    const frame=rig?.marineReloadFrame(run,reduced),pixels=g.getImageData(x+1,y+1,w-2,h-2).data;let hash=0;for(const value of pixels)hash=Math.imul(hash^value,16777619);
    records.push({weapon,reduced,phase:progress,heading,stage:frame?.stage,hash,unchanged:before===JSON.stringify(run)});
   }
  }
  g.fillStyle='#b9cec3';g.font='13px monospace';g.textAlign='left';g.fillText('Cinématique à deux segments, chargeur tenu au point de prise. Horloge réelle du jeu. Adaptation à vérifier artistiquement.',24,canvas.height-15);
  return{records,png:canvas.toDataURL()};
 },{zoom,base:!!base,directions});
 assert.equal(data.records.length,directions?48:36);assert.ok(data.records.every(r=>r.unchanged));assert.deepEqual(errors,[]);
 if(directions)for(let row=0;row<6;row++)assert.equal(new Set(data.records.slice(row*8,row*8+8).map(r=>r.hash)).size,8);
 fs.writeFileSync(path.join(out,directions?'reload-directions.png':zoom===1?'reload-native.png':'reload-detail.png'),Buffer.from(png.split(',')[1],'base64'));reports.push({zoom,directions,...data});
 }
 fs.writeFileSync(path.join(out,'reload-art.json'),JSON.stringify({browser:browser.version(),base:base||null,reports,errors},null,2));
 console.log('PASS',reports.reduce((n,r)=>n+r.records.length,0),'reload states');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1;});
