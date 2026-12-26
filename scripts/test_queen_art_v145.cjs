// Real chamber Queen renderer at native gameplay size. Assets stay untouched.
// node scripts/test_queen_art_v145.cjs <output-directory> [--base=commit]
// For the standalone UI, serve dist locally and add --offline --origin=http://127.0.0.1:8765
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const out=process.argv[2],base=process.argv.find(a=>a.startsWith('--base='))?.slice(7);
const offline=process.argv.includes('--offline');
const origin=process.argv.find(a=>a.startsWith('--origin='))?.slice(9)||'http://127.0.0.1:8765';
assert.ok(!(base&&offline),'base comparison uses source modules');
assert.ok(out,'output directory required');fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'});
 try{
 const page=await browser.newPage({viewport:{width:1840,height:1040}}),errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 await page.route('**/*',r=>{
  const u=new URL(r.request().url()),file=u.pathname.slice(1);
  if(u.origin!=='http://localhost:8176')return r.abort();
  if(!file)return r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#101c20}canvas{display:block}</style><canvas width="1840" height="1040"></canvas>'});
  if(!/^(prototype\/[a-z\d_.\/-]+\.(mjs|html|css|json|svg)|assets\/[a-z\d_.\/-]+\.(png|webp|wav|svg))$/i.test(file))return r.abort();
  if(base&&file==='prototype/queen-art.mjs')return r.fulfill({contentType:'text/javascript',body:execFileSync('git',['show',base+':'+file])});
  return r.fulfill({path:file,contentType:({'.mjs':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.wav':'audio/wav','.svg':'image/svg+xml'})[path.extname(file)]});
 });
 await page.goto('http://localhost:8176/');
 const result=await page.evaluate(async()=>{
  const {drawBroodQueen,loadBroodSprites}=await import('/prototype/queen-art.mjs');
  const {NEST}=await import('/prototype/queen-site.mjs');
  const art=loadBroodSprites(),canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
  const images=[];const collect=o=>{if(o instanceof Image)images.push(o);else if(o&&typeof o==='object')Object.values(o).forEach(collect)};collect(art);
  await Promise.all(images.map(im=>im.decode()));
  ctx.fillStyle='#101c20';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle='#b9e6d2';ctx.font='bold 14px monospace';ctx.fillText('HADLEY  /  CHAMBRE DE LA REINE',24,28);
  ctx.fillStyle='#e2eae6';ctx.font='bold 27px system-ui';ctx.fillText('Appui au sol · quatre poses, huit vues',24,62);
  const labels=['E','SE','S','SO','O','NO','N','NE'];ctx.textAlign='center';ctx.font='bold 14px monospace';
  labels.forEach((v,i)=>ctx.fillText(v,240+i*200,92));
  const poses=[['Garde','watch',0],['Pas','watch',30],['Anticipation','stagger',0],['Charge','charge',0]];
  const reports=[];
  for(const [j,[label,action,stride]] of poses.entries()){
   const top=104+j*220;ctx.textAlign='left';ctx.font='bold 17px system-ui';ctx.fillStyle='#e2eae6';ctx.fillText(label,24,top+94);
   ctx.font='12px monospace';ctx.fillStyle='#b1c6c1';ctx.fillText('163 px / PNG',24,top+117);
   for(let i=0;i<8;i++){
    const left=140+i*200,x=left+100,y=top+149;
    ctx.fillStyle='#26373b';ctx.fillRect(left+1,top+1,198,218);
    ctx.strokeStyle='#94c2b451';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(left+7,y+.5);ctx.lineTo(left+193,y+.5);ctx.stroke();
    const s={tick:100,queen:{phase:'escape',action,heading:i*Math.PI/4,stride},bossSpawned:true,enemies:[{type:'queen',x,y}],bossDefeated:false};
    const before=JSON.stringify(s);drawBroodQueen(ctx,s,art);const assertUnchanged=before===JSON.stringify(s);
    const p=ctx.getImageData(left+1,top+1,198,218).data;let hash=0;
    for(let k=0;k<p.length;k++)hash=Math.imul(hash^p[k],16777619);
    ctx.strokeStyle='#ffc37c';ctx.beginPath();ctx.moveTo(x-3,y);ctx.lineTo(x+3,y);ctx.moveTo(x,y-3);ctx.lineTo(x,y+3);ctx.stroke();
    reports.push({pose:label,heading:i,hash,saveUnchanged:assertUnchanged});
   }
  }
  ctx.fillStyle='#b8cfc7';ctx.font='13px monospace';ctx.textAlign='left';ctx.fillText('Croix ambre = centre au sol. PNG, collisions et poses sources inchangés. Reconstitution artistique, 1:1 non certifié.',24,1020);
  return {reports,images:images.length,png:canvas.toDataURL()};
 });
 const {png,...report}=result;
 assert.equal(report.reports.length,32);assert.ok(report.reports.every(v=>v.saveUnchanged));assert.equal(new Set(report.reports.map(r=>r.hash)).size,32);assert.deepEqual(errors,[]);
 fs.writeFileSync(path.join(out,'queen-poses.png'),Buffer.from(png.split(',')[1],'base64'));
 fs.writeFileSync(path.join(out,'queen-art.json'),JSON.stringify({browser:browser.version(),base:base||null,scope:'32 real renderer fixtures, no human 1:1 approval',...report,errors},null,2)+'\n');
 const local=name=>import(path.resolve('prototype',name+'.mjs'));
 const {create}=await local('core'),{SAVE_KEY,serializeRun,restoreRun}=await local('save');
 const {NEST,QUEEN_MISSION}=await local('queen-site');
 const {newProfile,PROFILE_KEY}=await local('meta'),{newProgression}=await local('progression');
 const profile=newProfile();profile.progression=newProgression(true);
 const s=create(1986,'weapon_m41a',QUEEN_MISSION);s.paused=true;s.nextSpawn=1e9;
 Object.assign(s.p,{x:NEST.seat.x-110,y:NEST.seat.y+35});
 const raw=serializeRun(s);assert.ok(restoreRun(raw).paused);
 const gamePage=offline?await browser.newPage():page;
 if(offline){
  gamePage.on('pageerror',e=>errors.push(String(e)));
  await gamePage.route(/^https?:/,r=>r.request().url().startsWith(origin+'/')?r.continue():(errors.push(r.request().url()),r.abort()));
  await page.close();
 }
 await gamePage.addInitScript(({key,raw,profileKey,profile})=>{localStorage.setItem(key,raw);localStorage.setItem(profileKey,JSON.stringify(profile));localStorage.setItem('as-volume','0');}, {key:SAVE_KEY,raw,profileKey:PROFILE_KEY,profile});
 for(const [width,height] of [[1440,900],[390,844]]){
  await gamePage.setViewportSize({width,height});
  await gamePage.context().setOffline(false);
  await gamePage.goto((offline?origin:'http://localhost:8176')+'/'+(offline?'offline/Aliens-Survivor.html':'prototype/index.html')+'?contrat='+QUEEN_MISSION+'&reprendre=1',{waitUntil:'networkidle'});
  if(offline)await gamePage.context().setOffline(true);
  await gamePage.waitForFunction(()=>document.querySelector('#save-status')?.textContent.includes('restaurée'));
  await gamePage.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(x=>x.close());document.querySelector('#field-console').style.display='none'});
  await gamePage.waitForTimeout(500);
  await gamePage.screenshot({path:path.join(out,'queen-chamber-'+width+'.png')});
 }
 assert.deepEqual(errors,[]);
 console.log('PASS',report.reports.length,'views, unchanged state,',report.images,'images, 2 restored chamber captures');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1;});
