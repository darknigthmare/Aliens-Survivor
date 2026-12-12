// node scripts/test_response_v141.cjs http://127.0.0.1:8765 /usr/bin/chromium [--offline] [1440|390|844]
// Serve dist/ after both builds. stdout is JSON. Browser storage lives only in disposable contexts.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {createHash}=require('node:crypto');
const {join}=require('node:path');
const origin=process.argv[2]||'http://127.0.0.1:8765';
const standalone=process.argv.includes('--offline'),mode=standalone?'offline':'web';
const selected=process.argv.slice(4).find(x=>x!=='--offline');
const screens=[[1440,900],[390,844],[844,390]].filter(([w])=>!selected||Number(selected)===w);
assert.ok(screens.length,'Unknown viewport');
const html=standalone?'/offline/Aliens-Survivor-Expeditions.html':'/prototype/expedition.html';
const entry=origin+html+'?monde=hadley';
const freeKey='aliens-survivor-expedition-1-hadley',careerKey='aliens-survivor-career-1-hadley';
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const report={version:'1.41',startedAt:new Date().toISOString(),mode,entry,
  command:'node scripts/test_response_v141.cjs '+origin+' '+process.argv.slice(3).join(' '),
  method:[
    'Hadley free exploration. Start with empty browser storage, recruit six through squad controls, board the APC and plot a convoy route on the map. Speed, formation, braking and new orders use real controls.',
    'For isolated scenarios, the starting APC is parked near Sacha facing the medical post in a copy of the recruited save. The loader and housing scenarios use fresh states with only the on-foot starting position changed. A subsequent checkpoint moves the player from the housing station to the north airlock in the live alarm save.',
    'No objective, treatment, delivery, evacuation or unlock is granted. Each scenario exercises a full document reload. Assertions inspect local saves with the normal decoder, HUD, modal controls and playfield geometry.',
    'Desktop uses keyboard, mouse and emulated standard Gamepad API. Mobile uses Chromium touch emulation with CDP for held controls. Native driver selection uses Playwright selectOption. No game code is replaced.',
    standalone?'Each opening of the packaged HTML downloads one document via HTTP, then the context goes offline. No direct file:// test.':'Served modules are checked against local SHA-256 digests.',
    'Headless Chromium. No physical device or human playtest, performance benchmark, audible output assessment or artistic approval.'
  ],screens:[],hashes:{},errors:[]};
async function checkBuild(browser){
  const files=standalone?[html]:['accueil.html','accueil.mjs','expedition.html','expedition-hud.css','world-view.mjs','world-engine.mjs','world-hadley.mjs',
    'expedition-pad.mjs','expedition-briefing.mjs','world-loader-art.mjs','world-team-art.mjs','world-freight-art.mjs',
    'world-horde.mjs','world-sites.mjs','field-audio.mjs','mobility-audio.mjs',
    'world-vehicles.mjs','world-render.mjs','world-squad.mjs','world-freight.mjs','world-civilians.mjs',
    'world-maintenance.mjs','world-career.mjs','world-freight-passage.mjs','expedition-assignment.mjs',
    'world-civilian-art.mjs','expedition-career.css','expedition-career.mjs',
    'world-specialists.mjs','world-defense.mjs','world-pack.mjs','expedition-support.mjs','world-atmosphere.mjs',
    'world-base.mjs','radio-audio.mjs','world-defense-art.mjs','world-contacts.mjs','field-fx.mjs',
    'expedition-base.css','expedition-base.mjs','world-atmosphere-art.mjs','world-tracker.mjs','radar.mjs',
    'gamepad.mjs','field-cues.mjs','expedition-rescue.mjs','world-boarding-art.mjs','world-crew-art.mjs',
    'world-medevac.mjs','world-works.mjs','world-convoy.mjs','world-colony.mjs','expedition-hadley.mjs','expedition-performance.mjs',
    'world-medevac-art.mjs','world-works-art.mjs','world-colony-art.mjs','world-crowd-art.mjs','world-convoy-art.mjs',
    'world-incident-art.mjs','world-space-audio.mjs','expedition-interventions.mjs',
    'world-stretcher.mjs','world-driver.mjs','world-grid.mjs','world-frontier.mjs',
    'world-stretcher-art.mjs','world-driver-art.mjs','world-grid-art.mjs','world-storm-art.mjs','world-frontier-art.mjs',
    'world-relief.mjs','world-relief-art.mjs','world-morale.mjs','world-incident.mjs','world-recovery.mjs'].map(x=>'/prototype/'+x);
  const context=await browser.newContext();
  try{
    for(const file of files){
      const response=await context.request.get(origin+file);
      assert.equal(response.status(),200,file);
      const local=readFileSync(join(__dirname,'..',standalone?'dist':'',file));
      report.hashes[file]=digest(await response.body());
      assert.equal(report.hashes[file],digest(local),file+' differs from served build');
      if(standalone)report.bytes=local.length;
      await response.dispose();
    }
  }finally{await context.close();}
}
const frames=(page,n=3)=>page.evaluate(n=>new Promise(resolve=>{
  function next(){if(--n===0)resolve();else requestAnimationFrame(next);}
  requestAnimationFrame(next);
}),n);

async function run(browser,width,height){
  const {hadley:world}=await import('../prototype/world-hadley.mjs');
  const {activeVehicle,beginWorld,decodeWorld,encodeWorld}=await import('../prototype/world-engine.mjs');
  const touch=width<900;
  const row={viewport:[width,height],reducedMotion:touch,controls:touch?'touch':'keyboard, mouse and emulated standard gamepad',captures:[],requests:0,openings:0,checkpoints:[],restarts:[],pad:[],layout:{},hud:{}};
  report.screens.push(row);
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,reducedMotion:touch?'reduce':'no-preference'});
  const page=await context.newPage();
  const key=freeKey;
  page.setDefaultTimeout(12000);
  page.on('pageerror',err=>report.errors.push(err.stack||err.message));
  page.on('request',req=>{
    if(!/^https?:/.test(req.url()))return;
    row.requests++;
    if(standalone&&(req.url()!==entry||!req.isNavigationRequest()))report.errors.push('External resource '+req.url());
  });
  page.on('response',res=>{if(res.status()>=400&&!res.url().endsWith('favicon.ico'))report.errors.push(res.status()+' '+res.url());});
  page.on('requestfailed',req=>{if(!req.url().endsWith('favicon.ico'))report.errors.push(req.url()+' '+req.failure()?.errorText);});
  const by=selector=>page.locator(selector);
  const text=selector=>by(selector).textContent();
  const input=selector=>touch?by(selector).tap():by(selector).click();
  const interact=()=>touch?input('[data-act="interact"]'):page.keyboard.press('e');
  const board=()=>touch?input('[data-act="board"]'):page.keyboard.press('v');
  const resume=()=>input('#resume');
  const raw=k=>page.evaluate(k=>localStorage.getItem(k),k);
  async function check(selector,scroll=false){
    const locator=by(selector);
    if(scroll)await locator.scrollIntoViewIfNeeded();
    const box=await locator.evaluate(el=>{
      const {x,y,width,height}=el.getBoundingClientRect();
      return {x,y,width,height,overflow:el.scrollWidth-el.clientWidth};
    });
    const {x,y,width:w,height:h,overflow}=box;
    assert.ok(w>0&&h>0&&x>=-1&&y>=-1&&x+w<=width+1&&y+h<=height+1&&overflow<=1,
      selector+' not readable '+JSON.stringify(box));
    row.layout[selector]=box;
    return box;
  }
  async function choose(selector){await check(selector,true);await input(selector);}
  async function openSquad(){
    if(touch)await input('#squad');else await page.keyboard.press('r');
    await by('#squad-panel[open]').waitFor();await check('#squad-panel');
  }
  async function closeSquad(){
    await input('#squad-close');await by('#squad-panel').waitFor({state:'hidden'});
  }
  async function capture(label){
    await frames(page);
    const path='/tmp/response-v141-'+mode+'-'+width+'x'+height+'-'+label+'.png';
    await page.screenshot({path});
    row.captures.push(path);
  }
  async function saved(result='playing'){
    const s=decodeWorld(await raw(key),world);
    assert.ok(s,'browser wrote an invalid Hadley save '+key);
    assert.equal(s.commandVersion,138);assert.equal(s.reliefVersion,139);assert.equal(s.frontierVersion,140);assert.equal(s.responseVersion,141);assert.equal(s.result,result);
    assert.equal(s.career,undefined);
    return s;
  }
  async function pause(){
    await input('#pause');await input('#save');
    await check('#field-pause');
    assert.match(await text('#pause-feedback'),/sauvegardée/i);
    return saved();
  }
  async function ready(){
    await by('.field:not([inert])').waitFor();
    assert.equal(await by('#world-select').inputValue(),world.id);
    await by('#field-pause').waitFor({state:'hidden'});
    await frames(page);
  }
  async function enter(fixture,reason){
    if(fixture){
      const encoded=encodeWorld(fixture);
      assert.ok(decodeWorld(encoded,world),'checkpoint rejected by decoder, '+reason);
      row.checkpoints.push({reason,tick:fixture.tick,zone:fixture.zone,player:[fixture.player.x,fixture.player.y],sha256:digest(encoded)});
      // Write the checkpoint once, before the next game document starts. The old
      // page can finish its normal pagehide save without overwriting the checkpoint.
      await page.addInitScript(({key,encoded,flag})=>{
        if(!sessionStorage.getItem(flag)){
          localStorage.setItem(key,encoded);
          sessionStorage.setItem(flag,'1');
        }
      },{key,encoded,flag:'response-checkpoint-'+row.checkpoints.length});
    }
    if(standalone)await context.setOffline(false);
    await page.goto(entry);row.openings++;
    if(standalone){
      await context.setOffline(true);
      assert.equal(await page.evaluate(()=>navigator.onLine),false);
    }
    await ready();
  }
  async function hold(first,action){
    const codes={left:'ArrowLeft',right:'ArrowRight',up:'ArrowUp',down:'ArrowDown',brake:'Shift',fire:'Space'};
    const session=touch?await context.newCDPSession(page):null,keys=[],points=[];
    const press=async name=>{
      keys.push(name);
      if(!touch)return page.keyboard.down(codes[name]);
      const b=await check('[data-hold="'+name+'"]');
      points.push({id:points.length+1,x:b.x+b.width/2,y:b.y+b.height/2});
      await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
    };
    try{await press(first);await action(press);}
    finally{
      if(touch){
        await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        await session.detach();
      }else for(const name of keys)await page.keyboard.up(codes[name]);
    }
  }
  async function hud(label){
    const geometry=await page.evaluate(()=>{
      const controls=['#map','#pause','#squad','#vehicle-status','#vehicle-energy','.objective','.field-status',
        '#route-status','#works-status','#colony-status','#medevac-status','#frontier-status','#stretcher-status','#driver-status','#grid-status','#convoy-status','#incident-status','.instruments','.dpad','.touch-actions','#prompt','#toast','#noise-status','#field-radio','#pack-warning','#uplink'];
      const boxes=controls.flatMap(id=>{
        const el=document.querySelector(id);
        if(!el||!el.getClientRects().length||getComputedStyle(el).opacity==='0')return [];
        // Empty inline messages may have a padding box on a small screen but no visible content.
        if(el.matches('#toast:empty,#prompt:empty'))return [];
        const {x,y,right,bottom}=el.getBoundingClientRect();
        return [{id,x,y,right,bottom}];
      });
      const overlaps=[];
      for(let i=0;i<boxes.length;i++)for(const b of boxes.slice(i+1)){
        const a=boxes[i];
        const left=document.querySelector(a.id),right=document.querySelector(b.id);
        if(left.contains(right)||right.contains(left))continue;
        if(Math.min(a.right,b.right)-Math.max(a.x,b.x)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.y,b.y)>2)overlaps.push([a.id,b.id]);
      }
      return {overlaps,clipped:boxes.filter(b=>b.x< -1||b.y< -1||b.right>innerWidth+1||b.bottom>innerHeight+1).map(b=>b.id)};
    });
    row.hud[label]=geometry;
    assert.deepEqual(geometry.clipped,[],label+' clipped');
    assert.deepEqual(geometry.overlaps,[],label+' HUD overlap '+JSON.stringify(geometry.overlaps));
  }
  if(!touch)await page.addInitScript(()=>{
    window.__heldButton=-1;
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[{
      mapping:'standard',connected:true,index:0,axes:[0,0,0,0],
      buttons:Array.from({length:17},(_,index)=>({pressed:index===window.__heldButton}))
    }]});
  });
  async function pad(index){
    assert.ok(!touch);
    row.pad.push(index);
    await page.evaluate(index=>window.__heldButton=index,index);await frames(page,3);
    await page.evaluate(()=>window.__heldButton=-1);await frames(page,2);
  }
  async function mapShot(label){
    if(touch)await input('#map');else await page.keyboard.press('m');
    await by('#atlas[open]').waitFor();await capture(label);
    await input('#close-map');await by('#atlas').waitFor({state:'hidden'});
  }
  async function walk(axis,to,retries=3){
    const i=axis==='x'?0:1;
    const pos=Number((await text('#telemetry')).match(/\d+/g)[i]);
    if(to===pos)return;
    const increasing=to>pos,dir=i?(increasing?'down':'up'):(increasing?'right':'left');
    await hold(dir,()=>page.waitForFunction(({i,to,increasing})=>{
      const here=Number(document.querySelector('#telemetry').textContent.match(/\d+/g)[i]);
      return increasing?here>=to:here<=to;
    },{i,to,increasing},{timeout:25000}));
    const reached=Number((await text('#telemetry')).match(/\d+/g)[i]);
    // CDP touchEnd can arrive several frames after a sprint crosses an integer
    // telemetry reading. Walk back into range using the same actual controls.
    if(Math.abs(reached-to)>1&&retries){
      (row.courseCorrections??=[]).push({axis,to,reached});
      await stopRunning();
      return walk(axis,to,retries-1);
    }
    assert.ok(Math.abs(reached-to)<=1,'missed '+axis+' = '+to+' by '+(to-reached)+' m');
  }
  async function runFast(){
    if(touch){
      if((await by('#run').getAttribute('aria-pressed'))!=='true')await input('#run');
    }else await page.keyboard.down('Shift');
  }
  async function stopRunning(){
    if(touch){
      if((await by('#run').getAttribute('aria-pressed'))==='true')await input('#run');
    }else await page.keyboard.up('Shift');
  }
  async function go(x,y,verticalFirst=false,fast=true){
    if(fast)await runFast();
    try{
      if(verticalFirst)await walk('y',y);
      await walk('x',x);
      if(!verticalFirst)await walk('y',y);
    }finally{if(fast)await stopRunning();}
  }
  async function phase(mission,state,timeout=24000){
    await by('#'+mission+'-status[data-phase="'+state+'"]').waitFor({state:'attached',timeout});
  }
  async function seen(label){
    await hud(label);await capture(label);
  }
  async function recovery(panel){
    if(touch){await openSquad();await choose('#recovery-open');}
    else await pad(10);
    await by('#recovery-panel').waitFor();
    if(!panel)return;
    await choose('#'+panel+'-open');await by('#'+panel+'-panel').waitFor();
    await check(panel==='convoy'?'#route-summary':'#'+panel+'-summary',true);
  }
  async function recruit(){
    if(!touch)await pad(4);else await openSquad();
    await by('#squad-panel[open]').waitFor();
    for(let i=0;i<3;i++){
      if(touch)await choose('#squad-near');else await pad(0);
    }
    await choose('#mobilize');
    await choose('[data-order="rally"]');
    const team=await saved();
    assert.equal(team.squad.members.filter(m=>m.recruited).length,6);
    await closeSquad();return team;
  }
  async function restart(name){
    const before=await pause();await enter();
    const after=await saved();
    for(const field of ['zone','seat','worldId'])assert.equal(after[field],before[field]);
    assert.ok(after.tick>=before.tick);
    row.restarts.push({name,before:before.tick,after:after.tick,seat:after.seat,zone:after.zone});
    return after;
  }
  async function guide(id){
    await recovery();await choose('#'+id+'-guide');
    if(await by('#squad-panel').isVisible())await closeSquad();
    await frames(page);
  }
  async function toggle(id){
    await choose(id);
    assert.equal(await by(id).getAttribute('aria-pressed'),'true');
  }
  async function stop(){
    await page.waitForFunction(()=>{
      const v=document.querySelector('#vehicle-status');
      return v.dataset.braking==='true'&&Number(v.dataset.speed)===0;
    });
  }
  async function drive(kind,metres,label){
    let before;
    await hold('up',async press=>{
      await page.waitForFunction(m=>{
        const remaining=document.querySelector('#bearing').dataset.metres;
        const speed=Number(document.querySelector('#vehicle-status').dataset.speed);
        return remaining!==''&&Number(remaining)<=m&&speed>0;
      },metres,{timeout:24000});
      before=Number(await by('#vehicle-status').getAttribute('data-speed'));
      await press('brake');await stop();
    });
    const pos=await text('#bearing');
    assert.ok(before>0);
    if(label)await seen(label);
    (row.stops??=[]).push({kind,before,after:Number(await by('#vehicle-status').getAttribute('data-speed')),pos});
    assert.equal(row.stops.at(-1).after,0);
  }
  async function position(x,y,message,base=beginWorld(world)){
    const fixture=structuredClone(base);
    Object.assign(fixture.player,{x,y,moving:false});
    await enter(fixture,message);
    const live=await saved();
    assert.ok(Math.hypot(live.player.x-x,live.player.y-y)<.2,message);
    return live;
  }
  const action=(group,name)=>choose('[data-'+group+'="'+name+'"]');
  async function chartPoint(x,y){
    const p=await by('#chart').evaluate((c,{x,y})=>({
      x:Number(c.dataset.ox)+x*Number(c.dataset.scale),y:Number(c.dataset.oy)+y*Number(c.dataset.scale),
      width:c.clientWidth,height:c.clientHeight
    }),{x,y});
    assert.ok(p.x>1&&p.y>1&&p.x<p.width-1&&p.y<p.height-1,JSON.stringify(p));
    const options={position:{x:p.x,y:p.y}};
    if(touch)await by('#chart').tap(options);
    else await by('#chart').click(options);
    await choose('#chart-convoy-add');
  }
  async function convoy(){
    await enter();const team=await recruit();
    await board();
    const apc=await saved();
    assert.equal(activeVehicle(apc)?.kind,'apc');
    assert.equal(apc.squad.members.filter(m=>m.aboard).length,6);
    await recovery('convoy');
    const start='[data-convoy="start"]';
    assert.ok(await by(start).isDisabled());
    await choose('#convoy-map');await by('#atlas[open]').waitFor();
    await check('#chart');
    await chartPoint(1040,420);await chartPoint(1080,410);
    await choose('#chart-convoy-undo');
    await chartPoint(1080,410);await capture('route-map');
    await choose('#chart-convoy-done');await by('#convoy-panel').waitFor();
    await toggle('[data-convoy-formation="left"]');
    await toggle('[data-convoy-speed="slow"]');
    await by('#convoy-member').selectOption('marine');
    await check(start,true);await capture('route-orders');await choose(start);
    const planned=await saved(),q=planned.convoy;
    assert.equal(q.points.length,2);
    for(const [i,[x,y]] of [[1040,420],[1080,410]].entries()){
      assert.equal(q.points[i].zone,'lv426');
      assert.ok(Math.hypot(q.points[i].x-x,q.points[i].y-y)<=2);
    }
    assert.equal(q.mode,'auto');assert.equal(q.formation,'left');
    assert.equal(q.speed,'slow');assert.equal(q.memberId,'marine');
    assert.ok(await by('#convoy-map').isDisabled());
    await closeSquad();await phase('route','auto');
    await page.waitForFunction(()=>Number(document.querySelector('#vehicle-status').dataset.speed)>2);
    await hold('brake',async()=>{await phase('route','paused');await stop();});
    await seen('route-manual');
    const paused=await restart('Route at manual stop');
    assert.equal(paused.convoy.mode,'paused');assert.deepEqual(paused.convoy.points,q.points);
    assert.equal(paused.convoy.speed,'slow');assert.equal(paused.convoy.formation,'left');
    await recovery('convoy');
    await toggle('[data-convoy-formation="file"]');
    await toggle('[data-convoy-speed="cruise"]');
    await by('#convoy-member').selectOption('marine');await choose(start);await closeSquad();
    await phase('route','auto');
    await page.waitForFunction(()=>Number(document.querySelector('#vehicle-status').dataset.speed)>3);
    await seen('route-escort');
    const resumed=await restart('Moving convoy');
    assert.equal(resumed.convoy.mode,'auto');assert.equal(resumed.convoy.formation,'file');
    assert.equal(resumed.convoy.memberId,'marine');assert.equal(resumed.convoy.speed,'cruise');
    await by('#route-status[data-index="1"]').waitFor({state:'attached',timeout:30000});
    await seen('route-leg2');
    await phase('route','arrived',30000);await seen('route-arrival');
    if(touch)await input('#map');else await page.keyboard.press('m');
    await by('#atlas[open]').waitFor();await check('#map-convoy');await capture('route-confirmed');
    await choose('#map-convoy');await by('#atlas[open][data-assignment="convoy"]').waitFor();
    await check('#chart-convoy-done');await capture('route-edit');
    await choose('#chart-convoy-done');await by('#convoy-panel').waitFor();
    await closeSquad();
    const done=await restart('Convoy arrival'),v=activeVehicle(done);
    assert.equal(done.convoy.mode,'arrived');assert.equal(done.convoy.index,2);
    assert.equal(done.convoy.escort.state,'close');assert.deepEqual(done.convoy.points,q.points);
    const distance=Math.hypot(v.x-q.points[1].x,v.y-q.points[1].y);
    assert.ok(distance<=1.4&&Math.abs(v.speed)<=.1);
    row.convoy={mapUndo:true,manualBrake:true,points:q.points,firstOrder:[q.formation,q.speed],
      resumed:resumed.convoy,arrival:done.convoy,distance};
    await recovery('convoy');await action('convoy','cancel');
    const dismissed=await saved();assert.equal(dismissed.convoy.points.length,0);
    assert.equal(dismissed.convoy.mode,'idle');
    return team;
  }
  async function medevac(team){
    const fixture=structuredClone(team),apc=fixture.vehicles.find(v=>v.kind==='apc');
    Object.assign(apc,{x:1033,y:464,heading:Math.atan2(-9,-14)});
    row.medicalSetup={x:apc.x,y:apc.y,heading:apc.heading};
    await enter(fixture,'Starting squad save. Only the parked APC is moved beside Sacha, facing the aid post.');
    await go(1029,461);await interact();
    await phase('stretcher','carry');await seen('patient');
    await recovery('medevac');await check('[data-medevac="load"]',true);
    await capture('medical-panel');await action('medevac','load');
    const loaded=await saved();
    assert.equal(loaded.stretcher.phase,'aboard');assert.equal(loaded.medevac.carrier,'apc');
    assert.equal(loaded.stretcher.patient,'sacha');
    assert.ok(loaded.squad.members.some(m=>m.id==='medic'&&m.aboard));
    await closeSquad();await phase('medevac','aboard');await seen('ambulance');
    await recovery('medevac');await action('medevac','unload');
    const ground=await saved();
    assert.equal(ground.seat,-1);assert.equal(ground.medevac.carrier,'');
    assert.equal(ground.stretcher.phase,'carry');assert.equal(ground.stretcher.patient,'sacha');
    await closeSquad();await seen('emergency-stop');
    await interact();await phase('medevac','aboard');
    const back=await restart('Sacha aboard APC after emergency landing');
    assert.equal(activeVehicle(back)?.kind,'apc');assert.equal(back.stretcher.phase,'aboard');
    assert.equal(back.stretcher.patient,'sacha');assert.equal(back.medevac.carrier,'apc');
    await drive('apc',8.4,'medical-transfer');
    await by('#stretcher-status[data-done="true"]').waitFor({state:'attached'});
    await seen('medical-done');
    const healed=await restart('Patient handed over');
    assert.equal(healed.stretcher.patient,'');assert.equal(healed.stretcher.done,true);
    assert.equal(healed.medevac.carrier,'');assert.equal(healed.medevac.elapsed,0);
    assert.ok(healed.stretcher.care>0);assert.equal(activeVehicle(healed)?.kind,'apc');
    row.medevac={loaded:loaded.stretcher,emergencyDrop:ground.stretcher,
      secondLoad:back.stretcher,done:healed.stretcher,apc:activeVehicle(healed)};
  }
  async function works(){
    const {WORKS}=await import('../prototype/world-works.mjs');
    async function align(point){
      // Brake input can miss the pickup window on a delayed touch frame.
      // Read the stopped position from an ordinary save and manoeuvre back
      // with the same two held controls. Never change the parked vehicle.
      for(let n=0;n<5;n++){
        await frames(page);
        if(await by('[data-act="interact"]').getAttribute('hidden')===null)return;
        const halted=await pause(),v=activeVehicle(halted);
        const gap=point.x-v.x;
        assert.ok(v.kind==='loader'&&v.speed===0&&Math.abs(gap)<8);
        (row.parkingCorrections??=[]).push({goal:point.x,stopped:v.x});
        await resume();
        await hold(gap<1?'down':'up',async press=>{
          await page.waitForTimeout(gap<1?800:480);
          await press('brake');await stop();
        });
      }
      assert.equal(await by('[data-act="interact"]').getAttribute('hidden'),null,'loader outside reach');
    }
    await position(1006.5,452.55,'On foot by the unladen Power Loader.');
    await board();const start=await saved();
    assert.equal(activeVehicle(start)?.kind,'loader');
    assert.equal(start.works.phase,'idle');assert.equal(start.works.index,0);
    await guide('works');await seen('loader-guide');await mapShot('works-map');
    const jobs=[];
    for(const [i,job] of WORKS.entries()){
      await drive('loader',3.3);await align(job.from);await seen('loader-stop'+(i+1));
      await interact();await phase('works','carry');await seen('loader-carry'+(i+1));
      const held=await saved(),v=activeVehicle(held);
      assert.equal(held.works.index,i);assert.equal(held.works.method,'loader');
      assert.ok(v.x<job.from.x&&job.from.x-v.x<=3.5);
      if(!i){
        const back=await restart('Loader carrying debris');
        assert.equal(back.works.phase,'carry');assert.equal(back.works.index,0);
        await guide('works');
      }
      await drive('loader',2.6);await align(job.to);
      await interact();await phase('works','secure');
      if(!i){
        await interact();await phase('works','carry');
        const stopped=await saved();
        assert.equal(stopped.works.index,0);assert.equal(stopped.works.elapsed,0);
        await interact();await phase('works','secure');
      }
      await seen('loader-fit'+(i+1));
      await phase('works',i===2?'complete':'ready');
      const current=await pause();await resume();
      assert.equal(current.works.index,i+1);assert.equal(current.works.driven,i+1);
      assert.equal(current.works.powered,i>=1);assert.equal(current.works.braced,i===2);
      jobs.push({name:job.name,gripX:v.x,fitX:activeVehicle(current).x,completed:current.works});
    }
    await seen('loader-complete');
    const installed=await restart('Debris cleared, generator connected, strut fitted');
    assert.equal(installed.works.phase,'complete');assert.equal(installed.works.driven,3);
    assert.ok(installed.works.powered&&installed.works.braced);
    row.works={interruptedFirstFit:true,jobs,final:installed.works};
  }
  async function colony(){
    const {colonySaved,HOUSING}=await import('../prototype/world-colony.mjs');
    await position(1054,458,'On foot by the housing emergency dispatch.');
    await guide('colony');await interact();await phase('colony','alert');
    await seen('housing-alert');await page.waitForTimeout(7400);
    const danger=await pause(),a=danger.colony;
    assert.ok(a.blocks[0].heat>65&&a.blocks[1].pressure<100&&a.blocks[2].pressure<42);
    assert.equal(colonySaved(danger),0);assert.deepEqual(a.locks,[false,false,false]);
    await resume();await walk('x',1062);await interact();await seen('airlocks');
    const sealed=await restart('Three housing links sealed');
    assert.ok(sealed.colony.isolated);assert.deepEqual(sealed.colony.locks,[true,true,true]);
    const arrival=await position(1200,523,'Active alarm save. Move only the player to the outside of block A.',sealed);
    assert.deepEqual(arrival.colony.locks,sealed.colony.locks);assert.equal(colonySaved(arrival),0);
    await interact();const inside=await saved();
    assert.equal(inside.zone,'block-a');assert.ok(inside.visited.includes('block-a'));
    await guide('colony');await seen('airlock-entry');await mapShot('housing-map');
    const room=HOUSING[0];
    await walk('y',Math.floor(room.fan.y));await interact();
    const fan=await saved();assert.equal(fan.colony.blocks[0].fan,true);
    await seen('fan');
    // The hall opening is 3 m wide. A rounded 13 m HUD coordinate alone
    // cannot tell which side of the jamb a late touch release has reached.
    let aligned=fan;
    for(let i=0;i<5&&Math.abs(aligned.player.y-room.group.y)>.92;i++){
      await hold(aligned.player.y>room.group.y?'up':'down',()=>frames(page,2));
      aligned=await pause();await resume();
    }
    assert.ok(Math.abs(aligned.player.y-room.group.y)<=.92,'outside the apartment entrance');
    await walk('x',room.group.x);
    await by('#prompt').filter({hasText:/Évacuer|Soigner/i}).waitFor({timeout:26000});
    await interact();let sent=await saved();
    if(sent.colony.blocks[0].treated&&!sent.colony.blocks[0].released){
      await interact();sent=await saved();
    }
    assert.ok(sent.colony.blocks[0].released);
    assert.equal(sent.colony.blocks[0].heat,0);assert.equal(sent.colony.blocks[0].pressure,100);
    await seen('evacuation');
    const moving=await restart('Block A residents evacuating');
    assert.ok(moving.colony.blocks[0].released);
    await by('#colony-title').filter({hasText:/2\/6/}).waitFor({timeout:28000});
    await seen('shelter');
    const done=await restart('Two residents at shelter');
    assert.equal(colonySaved(done),2);
    assert.ok(done.colony.blocks[0].people.every(p=>p.leg===room.path.length));
    row.colony={alert:a,isolated:sealed.colony.locks,fan:fan.colony.blocks[0],evacuating:moving.colony.blocks[0],
      evacuated:done.colony.blocks[0],safe:colonySaved(done),remaining:6-colonySaved(done)};
  }
  try{
    const team=await convoy();console.error(mode,width,'convoy, map and manual override PASS');
    await medevac(team);console.error(mode,width,'medical transport and handover PASS');
    await works();console.error(mode,width,'loader, three installations and interrupted fit PASS');
    await colony();console.error(mode,width,'housing alarm, ventilation and two evacuees PASS');
    assert.equal(await raw(careerKey),null,'exploration wrote to campaign');
    if(standalone)assert.equal(row.requests,row.openings);
    row.status='PASS';
  }catch(error){
    row.status='FAIL';row.failure=error.stack;
    row.lastUi=await by('body').innerText().catch(()=>null);
    await capture('failure').catch(()=>{});
    console.error(mode,width,error.stack);
  }finally{await context.close();}
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.argv[3]||undefined,headless:true});
  report.browser=browser.version();
  try{
    await checkBuild(browser);
    await Promise.all(screens.map(screen=>run(browser,...screen)));
    report.screens.sort((a,b)=>screens.findIndex(([w])=>w===a.viewport[0])-screens.findIndex(([w])=>w===b.viewport[0]));
    assert.deepEqual(report.errors,[]);
    assert.ok(report.screens.every(row=>row.status==='PASS'),'Viewport failure');
    report.captures=report.screens.reduce((n,row)=>n+row.captures.length,0);
    report.status='PASS';
  }catch(error){
    report.status='FAIL';report.failure=error.stack;console.error(error.stack);process.exitCode=1;
  }finally{
    await browser.close();report.finishedAt=new Date().toISOString();
    console.log(JSON.stringify(report,null,2));
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
