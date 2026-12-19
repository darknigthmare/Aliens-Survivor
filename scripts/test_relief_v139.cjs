// node scripts/test_relief_v139.cjs http://127.0.0.1:8765 /usr/bin/chromium [--offline] [1440|390|844]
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
const report={version:'1.39',startedAt:new Date().toISOString(),mode,entry,careerEntry,
  command:'node scripts/test_relief_v139.cjs '+origin+' '+process.argv.slice(3).join(' '),
  method:[
    'Hadley campaign. The deterministic v1.37 pilot plays the first three shifts in Node at 30 Hz. Its third debrief is re-encoded in the v1.38 shape without relief fields and passed through normal browser storage, migration, preview and confirmation.',
    'After confirming the extension, one preparation save sets Neri to 80 stress and 30 morale, the APC left side to 42 and loader drive to 10. No positioning, extension decision, rescued passenger, convoy delivery or victory is injected.',
    'Desktop uses keyboard and mouse plus an emulated standard Gamepad API. Mobile uses Chromium touch emulation and CDP for held controls. Native station select changes use Playwright selectOption. No game code is replaced.',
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
    'world-incident-art.mjs','world-space-audio.mjs',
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
const vehicle=(s,kind='apc')=>s.vehicles.find(v=>v.kind===kind);
async function thirdDebrief(){
  const {tour}=await import('./sim_career_v137.mjs');
  let third;
  const result=tour(30,{observe:(_,s)=>{if(s.career.stage===2)third=structuredClone(s);}});
  assert.equal(third.result,'complete');
  assert.equal(third.commandVersion,138);
  for(const field of ['reliefVersion','morale','incident','recovery','relief'])delete third[field];
  report.preparation={pilot:'scripts/sim_career_v137.mjs',hz:result.hz,rows:result.rows};
  return third;
}
async function run(browser,width,height,third){
  const {hadley:world}=await import('../prototype/world-hadley.mjs');
  const {activeVehicle,decodeWorld,encodeWorld}=await import('../prototype/world-engine.mjs');
  const touch=width<900;
  const row={viewport:[width,height],reducedMotion:touch,controls:touch?'touch':'keyboard, mouse and emulated standard gamepad',captures:[],requests:0,openings:0,checkpoints:[],pad:[],layout:{},hud:{}};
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
    const path='/tmp/relief-v139-'+mode+'-'+width+'x'+height+'-'+label+'.png';
    await page.screenshot({path});
    row.captures.push(path);
  }
  async function saved(result='playing'){
    const s=decodeWorld(await raw(key),world);
    assert.ok(s,'browser wrote an invalid Hadley save '+key);
    assert.equal(s.commandVersion,138);assert.equal(s.reliefVersion,139);assert.equal(s.result,result);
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
      },{key,encoded,flag:'relief-checkpoint-'+row.checkpoints.length});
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
        '#convoy-status','#incident-status','.instruments','.dpad','.touch-actions','#prompt','#toast','#noise-status','#field-radio','#pack-warning','#uplink'];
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
  async function walk(axis,to){
    const i=axis==='x'?0:1;
    const pos=Number((await text('#telemetry')).match(/\d+/g)[i]);
    if(Math.abs(to-pos)<1)return;
    const increasing=to>pos,dir=i?(increasing?'down':'up'):(increasing?'right':'left');
    await hold(dir,()=>page.waitForFunction(({i,to,increasing})=>{
      const here=Number(document.querySelector('#telemetry').textContent.match(/\d+/g)[i]);
      return increasing?here>=to:here<=to;
    },{i,to,increasing},{timeout:20000}));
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
  async function drive(direction,remaining,watchPatients=false){
    await hold(direction,async press=>{
      if(watchPatients){
        const warning=by('#convoy-hint').filter({hasText:/Ralentissez/i});
        await warning.waitFor();
        row.speedWarning=await warning.textContent();
      }
      await page.waitForFunction(distance=>{
        const m=document.querySelector('#bearing').dataset.metres;
        return !!m&&Number(m)<=distance;
      },remaining,{timeout:26000});
      await press('brake');
      await page.waitForFunction(()=>{
        const panel=document.querySelector('#vehicle-status');
        return panel.dataset.braking==='true'&&Number(panel.dataset.speed)===0;
      });
    });
    const s=await pause();await resume();
    const v=activeVehicle(s);
    assert.ok(v);assert.equal(v.speed,0);
    row.stops??=[];row.stops.push({vehicle:v.kind,x:v.x,y:v.y});
    return s;
  }
  async function openRecovery(){
    if(touch){await openSquad();await choose('#recovery-open');}
    else await pad(10);
    await by('#recovery-panel').waitFor();await check('#recovery-summary',true);
  }
  async function extension(){
    await enter(third,'Legacy third debrief, converted to v1.38 save fields');
    const old=await saved('complete');
    assert.equal(old.career.stage,2);
    assert.equal(old.relief,undefined);
    assert.equal(await by('#base-review').isVisible(),false);
    await choose('#career-review');await by('#career-panel[open]').waitFor();
    assert.equal(await by('#career-advance').isVisible(),false);
    assert.equal(await by('#career-track li').count(),3);
    assert.match(await text('#career-relief'),/facultatives/i);
    await check('#career-extend',true);await capture('legacy');
    await choose('#career-extend');await check('#career-confirm',true);await capture('preview');
    await choose('#career-cancel');
    // The six-second autosave may serialize the migrated v1.39 fields while
    // this panel is open. The entire decoded campaign must stay unchanged.
    assert.deepEqual(await saved('complete'),old);
    await choose('#career-extend');await choose('#career-confirm');
    await by('#career-panel').waitFor({state:'hidden'});await ready();
    const fourth=await saved();
    assert.match(await text('#expedition-kind'),/4\s*\/\s*5/);
    assert.equal(fourth.career.stage,3);assert.equal(fourth.career.history.length,3);
    assert.deepEqual(fourth.career.history.slice(0,2),old.career.history);
    assert.equal(fourth.career.roster.marine.specialty,'veteran');
    assert.equal(fourth.career.safe,1);
    await hud('deployment');await capture('deployment');
    row.extension={legacyStage:old.career.stage,cancelIntact:true,confirmedStage:fourth.career.stage,
      thirdHistory:fourth.career.history[2],marine:fourth.career.roster.marine};
    return fourth;
  }
  async function morale(fourth){
    const stress=structuredClone(fourth);
    Object.assign(stress.morale.crew.marine,{stress:80,morale:30});
    stress.recovery.sides.apc.left=42;
    vehicle(stress,'loader').maintenance.drive=10;
    await enter(stress,'Neri under pressure, APC left side at 42%, loader drive at 10%');
    if(touch)await openSquad();
    else{
      await pad(4);await by('#squad-panel[open]').waitFor();
      assert.equal(await page.evaluate(()=>document.activeElement.id),'squad-near');
    }
    for(let i=0;i<3;i++)if(touch)await choose('#squad-near');else await pad(0);
    const joined=await saved();
    assert.equal(joined.squad.members.filter(m=>m.recruited).length,3);
    const stances=['quiet','balanced','support'];
    for(const id of stances){
      const selector='[data-stance="'+id+'"]';
      await choose(selector);
      assert.equal(await by(selector).getAttribute('aria-pressed'),'true');
      const s=await saved();
      assert.equal(s.morale.stance,id);
      assert.equal(s.tick,joined.tick);
    }
    await check('#stance-hint',true);await capture('support');
    await choose('[data-member="marine"]');
    await check('#member-morale',true);
    assert.match(await text('#morale-state'),/sous pression/i);await capture('strained');
    const before=joined.morale.crew.marine;
    const meters=async values=>{
      for(const field of ['stress','morale']){
        assert.equal(await text('#'+field+'-value'),values[field]+'/100');
        assert.equal(await by('#'+field+'-meter').evaluate(el=>el.value),values[field]);
      }
    };
    await meters(before);
    await choose('#base-open');await by('#base-panel[open]').waitFor();
    await choose('[data-room="quarters"]');await choose('[data-base="upgrade"]');
    await choose('[data-base="rest"]');
    const rested=await saved();
    assert.equal(rested.base.rooms.quarters,2);
    assert.equal(rested.base.stock,joined.base.stock-6);
    const after=rested.morale.crew.marine;
    assert.equal(after.stress,before.stress-20);
    assert.equal(after.morale,before.morale+10);
    await check('#base-details',true);await capture('quarters');
    await input('#base-close');await frames(page);
    assert.equal(await by('[data-member="marine"]').getAttribute('aria-pressed'),'true');
    await check('#member-morale',true);assert.match(await text('#morale-state'),/stable/i);
    await meters(after);await capture('recovered');
    if(touch)await closeSquad();else {await pad(1);await by('#squad-panel').waitFor({state:'hidden'});}
    row.morale={stances,before,after,stockAfter:rested.base.stock};
  }
  async function transport(){
    await openRecovery();
    assert.match(await text('#recovery-summary'),/Gauche 42/);
    if(!touch){
      assert.equal(await page.evaluate(()=>document.activeElement.dataset.station),'navigation');
      await pad(15);
      assert.equal(await by('[data-station="navigation"]').inputValue(),'marine');
      assert.equal((await saved()).recovery.stations.navigation,'');
      await pad(0);
      assert.equal((await saved()).recovery.stations.navigation,'marine');
    }
    const assign=async (station,id)=>{
      const selector='[data-station="'+station+'"]';
      await check(selector,true);await by(selector).selectOption(id);
      assert.equal((await saved()).recovery.stations[station],id);
      assert.equal(await by(selector).inputValue(),id);
    };
    await assign('mechanic','marine');
    await assign('navigation','marine');
    assert.equal((await saved()).recovery.stations.mechanic,'');
    await assign('mechanic','scout');await assign('medic','medic');
    await check('#recovery-stations',true);await capture('stations');
    await choose('[data-recovery="repair"]');assert.equal((await saved()).recovery.sides.apc.left,100);
    await choose('#recovery-back');await closeSquad();
    await frames(page,4);
    if(touch)await board();else await pad(2);
    await capture('boarding');
    const seated=await saved();
    assert.equal(activeVehicle(seated)?.kind,'apc');
    assert.equal(seated.squad.members.filter(m=>m.aboard).length,3);
    await hud('aboard');await openRecovery();
    await check('[data-recovery="tow"]',true);await capture('winch');
    await choose('[data-recovery="tow"]');assert.equal((await saved()).recovery.tow,'loader');
    await choose('[data-recovery="release"]');assert.equal((await saved()).recovery.tow,null);
    await choose('[data-recovery="tow"]');await closeSquad();
    await hud('winch');await capture('towing');
    await page.waitForTimeout(2400);
    const pulled=await pause();await resume();
    const before=vehicle(seated,'loader'),after=vehicle(pulled,'loader');
    assert.equal(pulled.recovery.tow,null);
    assert.ok(after.y<before.y-1);
    assert.equal(after.maintenance.drive,35);
    await board();await capture('disembarking');
    assert.equal((await saved()).seat,-1);
    row.transport={reassigned:true,stations:seated.recovery.stations,left:seated.recovery.sides.apc.left,
      released:true,winchDistance:Math.hypot(after.x-before.x,after.y-before.y),drive:after.maintenance.drive};
  }
  async function rescueLift(){
    // Read the displayed coordinates to steer the unmodified game. Follow
    // the north side of the fire line and approach the hatch from the east.
    await runFast();await walk('x',1037);await walk('y',477);await stopRunning();
    await interact();await by('#incident-status').waitFor();
    await hud('alarm');await capture('alarm');await mapShot('alarm-map');
    const alarm=await saved();assert.equal(alarm.incident.saved,0);assert.equal(alarm.incident.phase,'crisis');
    const visits=[];
    const use=async (label,axis,n)=>{
      await walk(axis,n);await interact();
      const checkpoint=await saved();
      const property={valve:'sealed',fire:'extinguished',hatch:'broken',power:'powered'}[label];
      if(property)assert.ok(checkpoint.incident[property],label+' missed: '+JSON.stringify(checkpoint.player));
      visits.push({label,x:checkpoint.player.x,y:checkpoint.player.y,notice:await text('#toast')});
    };
    await walk('y',482);await use('valve','x',1044);await use('fire','x',1053);
    await walk('y',472);await use('hatch','x',1048);await capture('hatch');
    await use('power','x',1054);await walk('x',1061);await use('call','y',477);
    await hud('lift');await capture('lift');
    const called=await pause();assert.equal(called.incident.phase,'rising');await enter();
    const resumed=await saved();
    assert.equal(resumed.incident.phase,'rising');
    assert.ok(resumed.incident.remaining<=called.incident.remaining);
    assert.equal(resumed.morale.stance,'support');assert.ok(resumed.base.rested);
    await by('#prompt').filter({hasText:/Ouvrir/i}).waitFor({timeout:17000});
    await interact();assert.equal((await saved()).incident.people.length,3);await capture('passengers');
    await walk('x',1037);await walk('y',485);
    await by('#incident-hint').filter({hasText:/Évacuer/i}).waitFor();
    await hud('shelter');await capture('shelter');
    await interact();
    const safe=await saved();assert.equal(safe.incident.saved,3);
    await capture('saved');
    await runFast();await walk('y',453);await walk('x',999);await stopRunning();
    await interact();await by('#field-pause[open]').waitFor();
    const finished=await saved('complete');
    assert.equal(finished.career.stage,3);
    await choose('#career-review');await check('#career-relief',true);await capture('lift-report');
    await choose('#career-advance');await ready();
    const fifth=await saved();
    assert.equal(fifth.career.stage,4);assert.equal(fifth.relief.rescued,3);
    assert.match(await text('#expedition-kind'),/5\s*\/\s*5/);
    assert.equal(fifth.recovery.patient,'waiting');
    row.incident={visits,callTick:called.tick,reloadTick:resumed.tick,exposure:called.incident.exposure,
      evacuees:safe.incident.saved,returned:finished.player,successor:fifth.career.stage};
    return fifth;
  }
  async function convoy(fifth){
    assert.equal(fifth.morale.stance,'support');
    assert.deepEqual(fifth.recovery.stations,row.transport.stations);
    await openRecovery();
    for(const [job,memberId] of Object.entries(fifth.recovery.stations)){
      const station=by('[data-station="'+job+'"]');
      assert.equal(await station.inputValue(),memberId);
      assert.match(await station.locator('option:checked').textContent(),/réserve/i);
    }
    await closeSquad();row.transport.reserveRetained=true;
    for(let i=0;i<3;i++)await interact();
    assert.equal((await saved()).squad.members.filter(m=>m.recruited).length,3);
    await walk('y',451);await walk('x',1006);await board();
    assert.equal(activeVehicle(await saved())?.kind,'loader');
    await capture('loader');
    const empty=await drive('up',2.2);
    assert.ok(Math.abs(activeVehicle(empty).x-1027)<=3.3);
    await hud('patient');await capture('patient');
    await interact();assert.equal((await saved()).recovery.patient,'carried');
    await hud('carried');await capture('carried');
    await pause();await enter();
    const aboard=await saved();assert.equal(aboard.recovery.patient,'carried');
    assert.equal(activeVehicle(aboard)?.kind,'loader');
    await drive('down',1.1);await interact();
    const healed=await saved();
    assert.equal(healed.recovery.patient,'safe');assert.equal(healed.relief.phase,'awaiting');
    await by('#convoy-status').waitFor();
    assert.match(await text('#convoy-title'),/4 personnes/);
    await hud('clinic');await capture('clinic');await board();
    await walk('y',447);await walk('x',1006);await board();
    assert.equal(activeVehicle(await saved())?.kind,'apc');
    await drive('up',5);
    await by('#convoy-title').filter({hasText:/embarquement/i}).waitFor();
    await hud('loading');await capture('loading');
    await by('#objective').filter({hasText:/poste médical/i}).waitFor();
    const loaded=await pause();assert.equal(loaded.relief.phase,'transit');
    assert.equal(loaded.relief.carrier,'apc');await resume();
    assert.match(await text('#convoy-title'),/4 à bord/);
    await hud('transit');await capture('transit');
    await mapShot('transport-map');
    const braking=await drive('up',19,true);
    assert.ok(Math.abs(activeVehicle(braking).x-1108)<=10);
    assert.equal(braking.relief.phase,'transit');
    assert.ok(braking.relief.stability<100);
    await by('#convoy-title').filter({hasText:/transfert/i}).waitFor();
    await hud('triage');await capture('triage');await pause();await enter();
    const restoring=await saved();assert.equal(restoring.relief.phase,'transit');
    assert.ok(restoring.relief.elapsed>=braking.relief.elapsed);
    await by('#objective').filter({hasText:/extraire/i}).waitFor();
    const delivered=await pause();
    assert.equal(delivered.relief.phase,'delivered');
    assert.equal(await by('#convoy-status').isVisible(),false);
    await resume();await hud('delivered');await capture('delivered');
    await drive('down',12);await board();
    await walk('y',453);await walk('x',999);
    await interact();await by('#field-pause[open]').waitFor();
    const terminal=await saved('complete');
    assert.equal(terminal.career.stage,4);assert.equal(terminal.career.history.length,4);
    await choose('#career-review');await check('#career-relief',true);
    assert.equal(await by('#career-track li.past').count(),5);
    assert.match(await text('#career-relief'),/4 personnes transférées/i);
    assert.equal(await by('#career-extend').isVisible(),false);
    assert.equal(await by('#career-advance').isVisible(),false);await capture('final');
    const summary=await text('#career-relief');
    await enter(null,null,true);
    const restored=await saved('complete');
    assert.deepEqual(restored.career,terminal.career);assert.deepEqual(restored.relief,terminal.relief);
    await choose('#career-review');assert.equal(await text('#career-relief'),summary);
    row.convoy={loaded:loaded.relief,elapsedAtRestart:restoring.relief.elapsed,
      delivered:delivered.relief,summary,restored:true,returned:terminal.player};
  }
  try{
    const fourth=await extension();console.error(mode,width,'legacy debrief and opt-in PASS');
    await morale(fourth);console.error(mode,width,'stances and rest PASS');
    await transport();console.error(mode,width,'stations, APC and winch PASS');
    const fifth=await rescueLift();console.error(mode,width,'lift incident and evacuation PASS');
    await convoy(fifth);console.error(mode,width,'Liv, convoy, extraction and final reload PASS');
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
    const third=await thirdDebrief();
    for(const screen of screens)await run(browser,...screen,third);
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
