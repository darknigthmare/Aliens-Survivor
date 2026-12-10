// Real expedition renderers + a pose sheet, served only from the public local build.
// node scripts/check_film_creature_render.cjs [origin] [chromium] [output-directory]
const {chromium}=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
 const origin=process.argv[2]||'http://127.0.0.1:8765',out=process.argv[4]||'/tmp/film-creatures-v128';fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({executablePath:process.argv[3]||undefined,headless:true});
 const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))errors.push(r.status()+' '+r.url());});
 await page.route('**/qa-v128.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><html><body style="margin:0;background:#0a1519"><canvas id="sheet" width="1440" height="900"></canvas></body></html>'}));
 await page.goto(origin+'/qa-v128.html');
 const summary=await page.evaluate(async()=>{
  const {loadFilmCreature}=await import('/prototype/film-creature-loader.mjs'),{drawFilmCreature,FILM_CREATURES}=await import('/prototype/film-creatures.mjs');
  const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
  const frames=Object.fromEntries(['runner','protomorph','stompy'].map(id=>[id,loadFilmCreature(id)]));
  await Promise.all(Object.values(frames).flatMap(f=>Object.values(f)).map(im=>im.complete&&im.naturalWidth?null:new Promise((resolve,reject)=>{im.onload=resolve;im.onerror=()=>reject(Error(im.src));})));
  ctx.fillStyle='#13242a';ctx.fillRect(0,0,1440,900);ctx.font='20px system-ui';
  const rows=[];
  for(const [row,id] of ['runner','protomorph','stompy'].entries()){
   ctx.fillStyle='#d8e6d6';ctx.fillText(FILM_CREATURES[id].label,28,row*290+30);
   const poses=Object.keys(frames[id]);
   poses.forEach((pose,col)=>{const body={x:170+col*310,y:row*290+250,heading:0};ctx.strokeStyle='#e3bd78';ctx.beginPath();ctx.arc(body.x,body.y,5,0,Math.PI*2);ctx.stroke();
    drawFilmCreature(ctx,body,0,frames[id],id,{width:250,pose});ctx.fillStyle='#d5ccab';ctx.fillText(pose,70+col*310,row*290+278);});
   rows.push({id,poses,pivot:FILM_CREATURES[id].pivot});
  }
  return rows;
 });
 await page.screenshot({path:path.join(out,'pose-sheet.png')});
 const scenes=[];
 for(const worldId of ['fury161','nostromo','planet4','sevastopol']){
  const result=await page.evaluate(async worldId=>{
   const {beginWorld,encodeWorld,stepWorld,getZone,blocked}=await import('/prototype/world-engine.mjs');
   const {otherWorlds}=await import('/prototype/world-sites.mjs');
   const {loadWorldArt,drawScene}=await import('/prototype/world-render.mjs');
   const world=otherWorlds.find(w=>w.id===worldId),s=beginWorld(world),e=s.enemies.find(e=>e.kind==='warrior'&&e.hp>0);
   s.zone=e.zone;s.visited.push(e.zone);const z=getZone(world,e.zone);
   let placed=false;
   for(const [dx,dy] of [[-5,0],[5,0],[0,5],[0,-5]])if(!blocked(z,e.x+dx,e.y+dy)){Object.assign(s.player,{x:e.x+dx,y:e.y+dy});placed=true;break;}
   if(!placed)throw Error('No clear player placement in '+worldId);
   const art=loadWorldArt(world),ctx=document.querySelector('canvas').getContext('2d');
   const images=[];const collect=o=>{if(o instanceof Image)images.push(o);else if(o&&typeof o==='object'&&!(o instanceof Map))Object.values(o).forEach(collect);};collect(art);
   await Promise.all(images.map(im=>im.complete&&im.naturalWidth?null:new Promise((resolve,reject)=>{im.onload=resolve;im.onerror=()=>reject(Error(im.src));})));
   for(let i=0;i<30;i++)stepWorld(world,s,{},1/60);
   const before=encodeWorld(s);drawScene(ctx,1440,900,world,s,art,null);const after=encodeWorld(s);
   return {worldId,zone:s.zone,enemy:e.kind,saveUnchanged:before===after};
  },worldId);
  assert.ok(result.saveUnchanged);scenes.push(result);
  await page.screenshot({path:path.join(out,worldId+'.png')});
 }
 assert.equal(errors.length,0,errors.join('\n'));
 console.log(JSON.stringify({version:'1.28',browser:browser.version(),viewport:'1440x900',scope:'renderer fixture, not a human playtest or 1:1 approval',summary,scenes,errors},null,2));
 await browser.close();
})().catch(e=>{console.error(e);process.exitCode=1;});
