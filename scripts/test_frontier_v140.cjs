// node scripts/test_frontier_v140.cjs http://127.0.0.1:8765 /usr/bin/chromium [--offline] [1440|390|844]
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
const entry=origin+html+'?monde=hadley&campagne=1',careerEntry=entry;
const freeKey='aliens-survivor-expedition-1-hadley',careerKey='aliens-survivor-career-1-hadley';
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const report={version:'1.40',startedAt:new Date().toISOString(),mode,entry,careerEntry,
  command:'node scripts/test_frontier_v140.cjs '+origin+' '+process.argv.slice(3).join(' '),
  method:[
    'The v1.39 relief pilot completes the first five shifts at 30 Hz in Node. Its fifth debrief is re-encoded in the v1.39 shape without the new top-level fields, then loaded by the normal browser storage and migration path.',
    'The browser confirms the optional continuation, plays all five following shifts, extracts and restores the terminal save. It receives no other checkpoints, positions, completed objectives, rewards or victories.',
    'Navigation uses the visible meter readout, with corrective steps after overshoot. Grid routing reads the active task from the decoded local save. Both orders of the relay choices are covered across viewports.',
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

async function legacyDebrief(){
  const {reliefTour}=await import('./sim_relief_v139.mjs');
  let fifth;
  const result=reliefTour(30,undefined,(_,s)=>{fifth=structuredClone(s);});
  assert.equal(fifth.result,'complete');assert.equal(fifth.career.stage,4);
  assert.equal(fifth.reliefVersion,139);
  for(const field of ['frontierVersion','stretcher','driver','grid','frontier'])delete fifth[field];
  report.preparation={pilot:'scripts/sim_relief_v139.mjs',hz:result.hz,rows:result.rows,restores:result.restores,
    sha256:digest(readFileSync(join(__dirname,'sim_relief_v139.mjs')))};
  return fifth;
}
async function run(browser,width,height,fifth){
  const {hadley:world}=await import('../prototype/world-hadley.mjs');
  const {activeVehicle,decodeWorld,encodeWorld}=await import('../prototype/world-engine.mjs');
  const touch=width<900;
  const row={viewport:[width,height],reducedMotion:touch,controls:touch?'touch':'keyboard, mouse and emulated standard gamepad',captures:[],requests:0,openings:0,checkpoints:[],restarts:[],shifts:[],pad:[],layout:{},hud:{}};
  report.screens.push(row);
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,reducedMotion:touch?'reduce':'no-preference'});
  const page=await context.newPage();
  const key=careerKey;
  page.setDefaultTimeout(12000);
  page.on('pageerror',err=>report.errors.push(err.message));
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
    const path='/tmp/frontier-v140-'+mode+'-'+width+'x'+height+'-'+label+'.png';
    await page.screenshot({path});
    row.captures.push(path);
  }
  async function saved(result='playing'){
    const s=decodeWorld(await raw(key),world);
    assert.ok(s,'browser wrote an invalid Hadley save '+key);
    assert.equal(s.commandVersion,138);assert.equal(s.reliefVersion,139);assert.equal(s.frontierVersion,140);assert.equal(s.result,result);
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
  async function enter(fixture,reason,terminal=false){
    if(fixture){
      const encoded=encodeWorld(fixture);
      assert.ok(decodeWorld(encoded,world),'checkpoint rejected by decoder, '+reason);
      row.checkpoints.push({reason,tick:fixture.tick,stage:fixture.career.stage,sha256:digest(encoded)});
      // Write the checkpoint once, before the next game document starts. The old
      // page can finish its normal pagehide save without overwriting the checkpoint.
      await page.addInitScript(({key,encoded,flag})=>{
        if(!sessionStorage.getItem(flag)){
          localStorage.setItem(key,encoded);
          sessionStorage.setItem(flag,'1');
        }
      },{key,encoded,flag:'frontier-checkpoint-'+row.checkpoints.length});
    }
    if(standalone)await context.setOffline(false);
    await page.goto(careerEntry);row.openings++;
    if(standalone){
      await context.setOffline(true);
      assert.equal(await page.evaluate(()=>navigator.onLine),false);
    }
    if(terminal||fixture?.result==='complete')await by('#field-pause[open]').waitFor();
    else await ready();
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
        '#frontier-status','#stretcher-status','#driver-status','#grid-status','#convoy-status','#incident-status','.instruments','.dpad','.touch-actions','#prompt','#toast','#noise-status','#field-radio','#pack-warning','#uplink'];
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
    await choose('#'+panel+'-open');await by('#'+panel+'-panel').waitFor();
    await check('#'+panel+'-summary',true);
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
    await closeSquad();
  }
  async function restart(name){
    const before=await pause();await enter();
    const after=await saved();
    assert.deepEqual(after.career,before.career);
    assert.deepEqual(after.base,before.base);
    assert.equal(after.seat,before.seat);
    assert.ok(after.tick>=before.tick);
    row.restarts.push({name,stage:before.career.stage,before:before.tick,after:after.tick});
    return after;
  }
  async function extension(){
    await enter(fifth,'Legacy fifth debrief, converted to v1.39 save fields');
    const old=await saved('complete');
    assert.equal(old.career.stage,4);assert.equal(old.frontier,undefined);
    assert.equal(old.relief.phase,'delivered');
    assert.equal(await by('#base-review').isVisible(),false);
    await choose('#career-review');await by('#career-panel[open]').waitFor();
    assert.equal(await by('#career-advance').isVisible(),false);
    assert.equal(await by('#career-extend').isVisible(),false);
    assert.equal(await by('#career-track li').count(),5);
    await check('#career-frontier',true);await capture('legacy');
    await choose('#career-frontier');await check('#career-confirm',true);await capture('preview');
    await choose('#career-cancel');
    // Background save can serialize the new fields. Compare the entire migrated state.
    assert.deepEqual(await saved('complete'),old);
    await choose('#career-frontier');await choose('#career-confirm');
    await by('#career-panel').waitFor({state:'hidden'});await ready();
    const sixth=await saved();assert.equal(sixth.career.stage,5);
    assert.equal(sixth.career.history.length,5);
    assert.deepEqual(sixth.career.history.slice(0,4),old.career.history);
    assert.equal(sixth.career.roster.marine.specialty,old.career.roster.marine.specialty);
    assert.equal(sixth.career.safe,old.career.safe);
    assert.ok(sixth.career.roster.marine.xp>old.career.roster.marine.xp);
    await seen('deployment');
    row.extension={legacyStage:old.career.stage,cancelIntact:true,confirmedStage:6,
      people:old.relief.rescued+1,history:sixth.career.history,marine:sixth.career.roster.marine};
  }
  async function extract(stage,label){
    await go(world.extraction.x,world.extraction.y,true);
    await by('#prompt').filter({hasText:/Fin de sortie/i}).waitFor({timeout:15000});
    await interact();await by('#field-pause[open]').waitFor();
    const terminal=await saved('complete');
    assert.equal(terminal.career.stage,stage);
    assert.equal(terminal.seat,-1);
    const distance=Math.hypot(terminal.player.x-world.extraction.x,terminal.player.y-world.extraction.y);
    assert.ok(distance<=2.8);
    await choose('#career-review');await by('#career-panel[open]').waitFor();
    assert.equal(await by('#career-frontier').isVisible(),false);
    assert.equal(await by('#career-extend').isVisible(),false);
    await check('#career-story',true);
    const story=await text('#career-story');assert.ok(story.trim().length);
    await capture(label+'-report');
    row.shifts.push({mission:stage+1,seconds:terminal.time,hp:terminal.hp,stock:terminal.base.stock,
      distance,story,home:terminal.squad.members.filter(m=>m.recruited&&m.hp>0).length});
    if(stage===9){
      assert.equal(await by('#career-advance').isVisible(),false);
      await enter(null,null,true);
      assert.deepEqual(await saved('complete'),terminal);
      await choose('#career-review');assert.equal(await text('#career-story'),story);
      assert.equal(await by('#career-track li').count(),10);
      assert.equal(row.shifts.at(-1).home,6);
      await choose('#career-calls summary');
      await by('#career-calls[open]').waitFor();
      const entries=by('#career-calls li');
      row.journal=await entries.allTextContents();
      assert.ok(row.journal.length>=5&&row.journal.every(line=>line.trim()));
      await check('#career-calls li:first-child',true);
      await check('#career-calls li:last-child',true);
      row.finalReload=true;
      return;
    }
    await choose('#career-advance');await ready();
    const next=await saved();assert.equal(next.career.stage,stage+1);
    assert.equal(next.career.sorties,stage+1);
    const log=next.career.history.at(-1);
    assert.equal(log.stage,stage);assert.ok(log.won);
    assert.equal(log.home,6);assert.equal(log.lost,0);
    row.shifts.at(-1).next=log;
  }
  async function carry(){
    await recruit();await go(1029,461);
    await interact();await recovery('stretcher');
    const cancel='[data-stretcher="cancel"]';
    await check(cancel,true);await capture('orders');await choose(cancel);
    const interrupted=await saved();
    assert.equal(interrupted.stretcher.phase,'idle');assert.equal(interrupted.stretcher.done,false);
    await choose('[data-stretcher="start"][data-patient="sacha"]');
    await closeSquad();
    await phase('stretcher','carry');await seen('carry');
    const resumed=await restart('Sacha');
    assert.equal(resumed.stretcher.phase,'carry');assert.equal(resumed.stretcher.patient,'sacha');
    assert.equal(resumed.stretcher.carriers.length,2);
    await walk('x',1019);await walk('y',455);await phase('stretcher','handoff');
    await seen('handoff');
    await by('#stretcher-status[data-done="true"]').waitFor({state:'attached'});
    const healed=await pause();assert.ok(healed.stretcher.done);await resume();
    row.stretcher={cancelled:true,carriers:resumed.stretcher.carriers,
      care:healed.stretcher.care,done:healed.stretcher.done};
    await extract(5,'aid');
  }
  async function escort(){
    await recruit();await board();
    const crew=await saved();assert.equal(activeVehicle(crew)?.kind,'apc');
    assert.equal(crew.squad.members.filter(m=>m.aboard).length,6);
    assert.ok(crew.frontier.care>=80);
    const command=id=>choose('[data-driver="'+id+'"]');
    async function route(id){
      await by('#driver-member').selectOption('pilot');
      await command(id);
      const s=await saved();
      assert.equal(s.driver.memberId,'pilot');assert.equal(s.driver.mode,'auto');
      assert.equal(s.driver.route,id);
      await closeSquad();
    }
    await recovery('driver');await command('escort');
    assert.equal((await saved()).driver.phase,'convoy');
    await check('#driver-member',true);await capture('driver');
    await route('east');await phase('driver','convoy');
    await page.waitForFunction(()=>Number(document.querySelector('#vehicle-status').dataset.speed)>2);
    await hold('brake',()=>page.waitForFunction(()=>{
      const car=document.querySelector('#driver-status'),status=document.querySelector('#vehicle-status');
      return car.dataset.mode==='manual'&&Number(status.dataset.speed)===0;
    }));
    await seen('manual');await recovery('driver');await route('east');
    await page.waitForFunction(()=>Number(document.querySelector('#vehicle-status').dataset.speed)>6);
    await seen('route');
    const resumed=await restart('Auto drive');
    assert.equal(resumed.driver.mode,'auto');assert.equal(resumed.driver.route,'east');
    assert.equal(resumed.driver.memberId,'pilot');assert.equal(resumed.driver.phase,'convoy');
    await phase('driver','delivered',35000);await seen('delivered');
    await recovery('driver');await command('unload');
    const done=await saved();
    assert.equal(done.driver.phase,'complete');assert.equal(done.seat,-1);
    assert.equal(done.driver.landed,6);assert.ok(done.driver.assisted>=55);
    if(await by('#squad-panel').isVisible())await closeSquad();
    await board();await recovery('driver');await route('home');
    await by('#driver-status[data-mode="parked"]').waitFor({state:'attached',timeout:33000});
    await recovery('driver');await command('unload');
    if(await by('#squad-panel').isVisible())await closeSquad();
    const back=await saved();
    assert.equal(back.seat,-1);assert.equal(back.driver.phase,'complete');
    row.driver={manualOverride:true,resumed:resumed.driver,delivered:done.driver,
      landing:done.player,home:back.player};
    await extract(6,'convoy');
  }
  async function network(){
    const {gridPoints,gridReserves}=await import('../prototype/world-grid.mjs');
    await recruit();await go(1054,431);
    await interact();await phase('grid','fault');await seen('fault');
    const visits=[];
    let s=await saved(),atMain=true;
    for(let n=0;n<24&&s.grid.phase==='fault';n++){
      const target=gridPoints(s)[0];
      assert.ok(target,'broken grid has no next interaction');
      const x=Math.round(target.x),y=Math.round(target.y);
      // The service gallery is open across all three rooms at y=423.
      // Enter and leave by A. The partitions on the north side are solid.
      if(target.id==='restart'){
        await go(1056,431);await walk('x',1054);
      }else if(atMain){
        await go(1056,423);atMain=false;
      }else if(Math.abs(x-s.player.x)>2){
        await walk('y',423);await go(x,y);
      }else if(Math.abs(y-s.player.y)>1)await walk('y',y);
      // Isolated B regains pressure while crossing the gallery. If its valve
      // stops being a valid action, refresh the itinerary from a real save.
      if(target.id==='valve1'){
        try{
          if(touch)await by('[data-act="interact"]').tap({timeout:1500});
          else await interact();
        }catch(error){
          if(error.name!=='TimeoutError')throw error;
          const now=await pause();
          const next=gridPoints(now)[0];
          if(next?.id!=='fix1'||now.grid.cells[1].pressure<40)throw error;
          (row.reroutes??=[]).push({from:target.id,to:next.id,pressure:now.grid.cells[1].pressure});
          await resume();s=now;
          continue;
        }
      }else await interact();
      const checkpoint=await saved();
      assert.ok(checkpoint.tick>=s.tick&&checkpoint.grid.phase!=='idle');
      visits.push({id:target.id,x:checkpoint.player.x,y:checkpoint.player.y,notice:await text('#toast')});
      s=checkpoint;
      if(target.id==='lock1')await seen('isolated');
      if(target.id==='patch2'){
        await seen('sealed');
        s=await restart('Grid');
        assert.equal(s.grid.phase,'fault');
        assert.deepEqual(s.grid.locks,[true,true]);
        assert.equal(s.grid.cells[2].breach,'patched');
      }
    }
    assert.equal(s.grid.phase,'stable');assert.equal(gridReserves(s),3);
    assert.ok(s.grid.cells.every(cell=>cell.repaired));
    assert.ok(visits.some(v=>v.id==='patch2'));
    await phase('grid','stable');await seen('online');await mapShot('grid-map');
    row.grid={visits,cells:s.grid.cells,reserves:gridReserves(s)};
    await extract(7,'grid');
  }
  async function calls(){
    await recruit();await go(1019,418);await interact();
    await phase('frontier','choose');await seen('choice');await mapShot('radio-map');
    const first=width===844?'tower':'shelter';
    const target={tower:[1039,418],shelter:[1019,402]};
    const second=first==='tower'?'shelter':'tower';
    await go(...target[first]);await interact();await phase('frontier','link');await seen('first');
    const started=await saved();assert.equal(started.frontier.first,first);
    assert.equal(started.frontier.reserves,3);assert.equal(started.frontier.convoy,2);
    await phase('frontier','window');await seen('window');
    await go(...target[second]);await interact();await phase('frontier','link');
    await seen('second');
    await phase('frontier','done');const connected=await pause();await resume();
    assert.equal(connected.frontier.links,3);
    row.radio={first,second,links:connected.frontier.links,log:connected.frontier.log};
    await extract(8,'calls');
  }
  async function beacon(){
    const {holdDuration,frontierEnding}=await import('../prototype/world-frontier.mjs');
    await recruit();await go(1034,459);await interact();
    await phase('frontier','hold');await seen('beacon');
    const started=await saved();assert.equal(started.frontier.links,3);
    const duration=holdDuration(started.frontier);
    assert.equal(duration,13);
    await page.waitForTimeout(3300);
    await seen('defense');const resumed=await restart('Beacon');
    assert.equal(resumed.frontier.phase,'hold');
    assert.ok(resumed.frontier.elapsed>0&&resumed.frontier.elapsed<duration);
    await phase('frontier','done',36000);await seen('signal');
    await extract(9,'final');
    const final=await saved('complete'),outcome=frontierEnding(final);
    assert.equal(outcome.id,'dawn');
    assert.equal(final.career.sorties,9);
    assert.ok(final.career.history.every(record=>record.won&&!record.lost));
    row.beacon={duration,reloadAt:resumed.frontier.elapsed,story:final.frontier,ending:outcome.id};
  }
  try{
    await extension();console.error(mode,width,'legacy debrief and optional continuation PASS');
    await carry();console.error(mode,width,'6 stretcher and handoff PASS');
    await escort();console.error(mode,width,'7 assisted convoy and return PASS');
    await network();console.error(mode,width,'8 grid restoration PASS');
    await calls();console.error(mode,width,'9 both calls PASS');
    await beacon();console.error(mode,width,'10 beacon and final reload PASS');
    assert.equal(await raw(freeKey),null,'campaign wrote to exploration');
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
    const fifth=await legacyDebrief();
    await Promise.all(screens.map(screen=>run(browser,...screen,fifth)));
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
