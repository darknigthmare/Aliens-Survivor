// Isolated browser fixtures through public simulation/render APIs; no personal storage.
// node scripts/test_sensing_v131.cjs [origin] [chromium]
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const origin=process.argv[2]||'http://127.0.0.1:8766';
(async()=>{
 const browser=await chromium.launch({executablePath:process.argv[3]||undefined,headless:true}),rows=[];
 try{
  for(const [width,height] of [[1440,900],[390,844],[844,390]]){
   const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'}),page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))errors.push(r.status()+' '+r.url());});
   await page.goto(origin+'/prototype/index.html?mission=mission_extract');
   await page.waitForFunction(()=>document.querySelector('#motion-display')?.getAttribute('aria-label'));
   await page.locator('#restart').click();
   await page.waitForFunction(()=>!document.querySelector('#field-console').open);
   const result=await page.evaluate(async()=>{
    const {create,addEnemy,step,clearLine,snapshot}=await import('./core.mjs');
    const {sensorScan}=await import('./sensing.mjs');
    const {drawRadar,loadTrackerViewer}=await import('./radar.mjs');
    const {drawDarkness}=await import('./sensing-view.mjs');
    const viewer=loadTrackerViewer();await viewer.decode();
    const host=document.createElement('section');host.style='position:fixed;inset:0;z-index:99999;background:#111b20;color:#dce8e7;padding:12px;box-sizing:border-box;font:14px monospace;overflow:auto';
    document.body.append(host);const title=document.createElement('h2');title.textContent='Détecteur · contrôles v1.31';title.style='font:16px monospace';host.append(title);
    const grid=document.createElement('div');grid.style='display:flex;flex-wrap:wrap;gap:12px';host.append(grid);
    const facts=[];
    for(const mode of ['absent','dark','lit']){
     const rules={directives:mode==='absent'?[]:['panne'],alert:0,daily:''};
     const s=create(71,mode==='absent'?'weapon_m41a':'weapon_motion_tracker','mission_extract','marine',{rules});
     s.enemies=[];s.nextSpawn=1e9;s.p.reload=9999;for(const w of s.supportWeapons)w.reload=9999;
     const e=addEnemy(s,'warrior',s.p.x+400,s.p.y);addEnemy(s,'egg',s.p.x+70,s.p.y+70);
     s.radarUntil=999;s.radarRange=500;step(s); // genuine movement, including a stationary egg.
     if(mode==='lit')s.zones.push({x:e.x,y:e.y,r:36,damage:0,until:999,nextTick:999,lightRadius:100});
     const card=document.createElement('article');card.style='background:#18272e;padding:8px;width:164px';
     const label=document.createElement('p');label.textContent=mode==='absent'?'Sans équipement':mode==='dark'?'Panne · portée 350':'Zone éclairée · 500';label.style='font-size:11px';card.append(label);
     const canvas=document.createElement('canvas');canvas.width=canvas.height=164;card.append(canvas);grid.append(card);
     const before=snapshot(s),scan=sensorScan(s,(a,b)=>clearLine(s.grid,a,b));drawRadar(canvas.getContext('2d'),s,viewer,scan);
     facts.push({mode,contacts:scan.contacts.length,available:scan.available,range:scan.range,darkRange:scan.darkRange,unchanged:snapshot(s)===before});
     if(mode==='lit'){
      const scene=document.createElement('canvas');scene.width=520;scene.height=180;scene.style='display:block;margin-top:12px;max-width:100%';host.append(scene);
      const c=scene.getContext('2d'),ox=s.p.x-40,oy=s.p.y-90;
      c.fillStyle='#56716e';c.fillRect(0,0,scene.width,scene.height);c.strokeStyle='#6b8581';
      for(let x=0;x<scene.width;x+=32){c.beginPath();c.moveTo(x,0);c.lineTo(x,180);c.stroke();}
      for(let y=0;y<180;y+=32){c.beginPath();c.moveTo(0,y);c.lineTo(scene.width,y);c.stroke();}
      c.fillStyle='#d5e5e2';c.fillRect(s.p.x-ox-5,85,10,10);c.fillStyle='#d6a36a';c.fillRect(e.x-ox-5,85,10,10);
      drawDarkness(c,s,ox,oy,scene.width,scene.height,(a,b)=>clearLine(s.grid,a,b));
     }
    }
    return facts;
   });
   assert.equal(result[0].contacts,0);assert.equal(result[0].available,false);
   assert.equal(result[1].contacts,0);assert.equal(result[1].darkRange,350);assert.equal(result[2].contacts,1);
   assert(result.every(r=>r.unchanged));assert.deepEqual(errors,[]);
   const screenshot='/tmp/sensing-v131-'+width+'x'+height+'.png';await page.screenshot({path:screenshot});
   rows.push({width,height,status:'PASS',facts:result,errors,screenshot});await context.close();
  }
  console.log(JSON.stringify({version:'v1.31',status:'PASS',method:'Isolated fixtures through public simulation/render APIs after live deployment smoke.',rows},null,2));
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exit(1);});
