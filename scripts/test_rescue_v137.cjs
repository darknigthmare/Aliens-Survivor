// node scripts/test_rescue_v137.cjs http://127.0.0.1:8765 /usr/bin/chromium [--offline] [1440|390|844]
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
const entry=origin+html+'?monde=hadley',careerEntry=entry+'&campagne=1';
const freeKey='aliens-survivor-expedition-1-hadley',careerKey='aliens-survivor-career-1-hadley';
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const report={version:'1.37',startedAt:new Date().toISOString(),mode,entry,careerEntry,
  command:'node scripts/test_rescue_v137.cjs '+origin+' '+process.argv.slice(3).join(' '),
  method:[
    'Hadley free exploration and the optional campaign in independent local save slots. Real keyboard, pointer or emulated touch commands with unmodified game code.',
    'Preparation saves place the recruited team six metres from the traffic control door, an APC at drive 0, steering 0 and fuel 35, and a parked Power Loader next to a spool. A second Loader checkpoint repositions the loaded chassis and attached crate A facing the APC. Fixtures use the production encoder and decoder in an inactive slot.',
    'The first campaign sortie is exercised with a walk from the pad to the beacon, Mina and her shelter. No civilian state, completed assignment, successful repair or campaign win is injected.',
    standalone?'Each opening of the packaged HTML downloads one document via HTTP, then the context goes offline. The campaign is reopened in the same profile to test restore. No direct file:// test.':'Desktop and mobile web include a menu launch and a campaign reload. Served modules are checked against local SHA-256 digests.',
    'Headless Chromium, keyboard and mouse or emulated touch. No hardware or human playtest, performance benchmark or artistic approval.'
  ],screens:[],hashes:{},errors:[]};
async function checkBuild(browser){
  const files=standalone?[html]:['accueil.html','accueil.mjs','expedition.html','expedition-hud.css','world-view.mjs','world-engine.mjs','world-hadley.mjs',
    'expedition-pad.mjs','expedition-briefing.mjs','world-loader-art.mjs','world-team-art.mjs','world-freight-art.mjs',
    'world-horde.mjs','world-sites.mjs','field-audio.mjs','mobility-audio.mjs',
    'world-vehicles.mjs','world-render.mjs','world-squad.mjs','world-freight.mjs','world-civilians.mjs',
    'world-maintenance.mjs','world-career.mjs','world-freight-passage.mjs','expedition-assignment.mjs',
    'world-civilian-art.mjs','expedition-career.css','expedition-career.mjs'].map(x=>'/prototype/'+x);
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
const member=(s,id='marine')=>s.squad.members.find(m=>m.id===id);
const vehicle=(s,kind='apc')=>s.vehicles.find(v=>v.kind===kind);
const civilian=s=>s.civilians.find(c=>c.id==='mina');
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
async function run(browser,width,height){
  const {hadley:world}=await import('../prototype/world-hadley.mjs');
  const {activeVehicle,beginWorld,decodeWorld,encodeWorld}=await import('../prototype/world-engine.mjs');
  const {passageBlocked}=await import('../prototype/world-freight.mjs');
  const touch=width<900;
  const row={viewport:[width,height],controls:touch?'touch':'keyboard and mouse',captures:[],requests:0,openings:0,layout:{},hud:{}};
  report.screens.push(row);
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,reducedMotion:touch?'reduce':'no-preference'});
  const page=await context.newPage();
  let key=freeKey;
  page.setDefaultTimeout(10000);
  page.on('pageerror',err=>report.errors.push(err.message));
  page.on('request',req=>{
    if(!/^https?:/.test(req.url()))return;
    row.requests++;
    if(standalone&&(![entry,careerEntry].includes(req.url())||!req.isNavigationRequest()))report.errors.push('External resource '+req.url());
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
  async function checkPrimary(selector){
    await check(selector,true);
    const ratio=await by(selector).evaluate(el=>{
      const style=getComputedStyle(el);
      function luminance(rgb){
        const [r,g,b]=rgb.match(/[\d.]+/g).map(value=>{
          const c=Number(value)/255;
          return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;
        });
        return .2126*r+.7152*g+.0722*b;
      }
      const a=luminance(style.color),b=luminance(style.backgroundColor);
      return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
    });
    row.contrast??={};row.contrast[selector]=ratio;
    assert.ok(ratio>=4.5,selector+' contrast '+ratio);
  }
  async function openSquad(){
    if(touch)await input('#squad');else await page.keyboard.press('r');
    await by('#squad-panel[open]').waitFor();await check('#squad-panel');
  }
  async function closeSquad(){
    await input('#squad-close');await by('#squad-panel').waitFor({state:'hidden'});
  }
  async function capture(label){
    await frames(page);
    const path='/tmp/rescue-v137-'+mode+'-'+width+'x'+height+'-'+label+'.png';
    await page.screenshot({path});
    row.captures.push(path);
  }
  async function saved(result='playing'){
    const s=decodeWorld(await raw(key),world);
    assert.ok(s,'browser wrote an invalid Hadley save '+key);
    assert.equal(s.result,result);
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
  async function enter(url){
    if(standalone)await context.setOffline(false);
    await page.goto(url);row.openings++;
    if(standalone){
      await context.setOffline(true);
      assert.equal(await page.evaluate(()=>navigator.onLine),false);
    }
    await ready();
  }
  async function restore(fixture){
    assert.equal(key,freeKey);
    await page.selectOption('#world-select','auriga');
    await frames(page);await input('#pause');
    if(fixture){
      const encoded=encodeWorld(fixture);
      assert.ok(decodeWorld(encoded,world),'fixture rejected by decoder');
      await page.evaluate(([key,raw])=>localStorage.setItem(key,raw),[key,encoded]);
    }
    await page.selectOption('#world-select',world.id);await ready();
  }
  async function hold(first,action){
    const codes={left:'ArrowLeft',right:'ArrowRight',up:'ArrowUp',down:'ArrowDown',brake:'Shift'};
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
        '.instruments','.dpad','.touch-actions','#prompt','#toast','#civilian-guide'];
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
  async function pickPoint(order){
    await choose('[data-member-order="'+order+'"]');
    await by('#atlas[open]').waitFor();
    await check('#atlas');
    if(order==='move'){
      if(touch){
        const b=await check('#chart',true);
        await page.touchscreen.tap(b.x+b.width/2+12,b.y+b.height/2);
      }else{
        await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowRight');
      }
    }
    await check('#chart-order-confirm',true);await capture(order+'-map');
    if(!touch&&order==='move')await page.keyboard.press('Enter');
    else await input('#chart-order-confirm');
    await by('#atlas').waitFor({state:'hidden'});await by('#squad-panel[open]').waitFor();
    const s=await saved(),at=member(s,order==='move'?'scout':'marine').task;
    assert.equal(at.order,order);assert.equal(at.zone,'lv426');return at;
  }
  async function assignments(){
    await hud('departure');
    for(let i=0;i<3;i++)await interact();
    await openSquad();
    await choose('[data-order="hold"]');
    const base=await saved();
    assert.ok(base.squad.members.every(m=>m.recruited));
    await check('#civilian-summary',true);await check('#passage-summary',true);
    await capture('squad');
    await closeSquad();await pause();
    const fixture=structuredClone(base);
    Object.assign(fixture.player,{x:1022,y:502});
    fixture.squad.members.forEach((m,i)=>Object.assign(m,{x:1021+i,y:502}));
    await restore(fixture);await openSquad();
    await choose('[data-member="marine"]');
    const orders=['follow','retreat','cover','hold','rally','group'];
    let frozen;
    for(const order of orders){
      await choose('[data-member-order="'+order+'"]');
      const s=await saved();frozen??=s.tick;
      assert.equal(s.tick,frozen);
      assert.equal(member(s).task?.order,order==='group'?undefined:order);
      assert.equal(s.squad.order,'hold');
      if(order==='hold')await capture('individual');
    }
    const guard=await pickPoint('guard');
    assert.equal(guard.x,1022);assert.equal(guard.y,508);
    await choose('[data-member="scout"]');
    const move=await pickPoint('move');
    assert.ok(move.x>member(fixture,'scout').x+.15,'the new point should be east of the scout');
    await choose('#collective-orders');await choose('[data-order="cover"]');
    const assigned=await saved();
    assert.equal(assigned.tick,frozen);assert.equal(assigned.squad.order,'cover');
    assert.deepEqual(member(assigned).task,guard);assert.deepEqual(member(assigned,'scout').task,move);
    assert.equal(member(assigned,'medic').task,undefined);
    await closeSquad();await pause();await restore();
    let posted;
    for(let attempt=0;attempt<5;attempt++){
      await page.waitForTimeout(700);posted=await pause();
      if(dist(member(posted),guard)<1.9&&dist(member(posted,'scout'),move)<.5)break;
      if(attempt<4)await resume();
    }
    assert.deepEqual(member(posted).task,guard);assert.deepEqual(member(posted,'scout').task,move);
    const guardDistance=dist(member(posted),guard),pointDistance=dist(member(posted,'scout'),move);
    assert.ok(guardDistance<1.9);assert.ok(pointDistance<.5);
    await resume();await capture('posted');
    await openSquad();await choose('[data-order="rally"]');
    const rallied=await saved();
    assert.equal(rallied.squad.order,'follow');assert.ok(rallied.squad.members.every(m=>!m.task));
    await closeSquad();await pause();
    row.assignments={orders,guard,move,guardDistance,pointDistance,simulationPaused:true,overridesPersisted:true,rallied:true};
  }
  async function maintenance(){
    const broken=beginWorld(world);
    vehicle(broken).maintenance={fuel:35,drive:0,steering:0};
    await restore(broken);await board();await frames(page);
    const aboard=await saved();
    assert.equal(activeVehicle(aboard)?.kind,'apc');
    await check('#vehicle-energy');await hud('breakdown');await capture('breakdown');
    await board();assert.equal((await saved()).seat,-1);
    const repair='[data-service="repair"]',refuel='[data-service="refuel"]';
    if(touch){await openSquad();await choose(repair);}
    else{await page.keyboard.press('h');await openSquad();}
    const first=vehicle(await saved()).maintenance;
    assert.deepEqual(first,{fuel:35,drive:100,steering:0});
    await check('#maintenance-status',true);await capture('maintenance');
    await choose(repair);await choose(refuel);
    const fixed=vehicle(await saved()).maintenance;
    assert.deepEqual(fixed,{fuel:100,drive:100,steering:100});
    assert.ok(await by(refuel).isDisabled());assert.ok(await by(repair).isDisabled());
    await closeSquad();await pause();await restore();
    await board();
    assert.deepEqual(activeVehicle(await saved()).maintenance,fixed);
    await hold('up',async press=>{
      await page.waitForFunction(()=>Number(document.querySelector('#vehicle-status').dataset.speed)>2);
      await press('brake');
      await page.waitForFunction(()=>{
        const panel=document.querySelector('#vehicle-status');
        return panel.dataset.braking==='true'&&Number(panel.dataset.speed)===0;
      });
    });
    const used=activeVehicle(await pause()).maintenance;
    assert.ok(used.fuel<100&&used.drive<100);
    row.maintenance={initial:vehicle(broken).maintenance,first,fixed,persisted:true,afterDriving:used};
  }
  async function passage(){
    const fixture=beginWorld(world);
    const spool=s=>s.freight.blockers.find(c=>c.id==='3');
    Object.assign(vehicle(fixture,'loader'),{x:1010.65,y:464,heading:Math.PI});
    Object.assign(fixture.player,{x:1010.65,y:465.55});
    await restore(fixture);await openSquad();
    await choose('[data-route="blocker-3"]');
    assert.match(await text('#objective'),/bobine 3/i);
    await board();
    assert.equal(activeVehicle(await saved())?.kind,'loader');
    await hud('bobine');await capture('blocked');
    await interact();const raised=await saved();
    assert.equal(spool(raised).state,'held');
    assert.equal(passageBlocked(raised),3,'lifting the reel in place does not clear the path');
    await capture('lifted');
    // Keep the grabber facing the passage, reverse until the load clears it.
    let moved=raised;
    for(let i=0;i<4;i++){
      await hold('down',async press=>{
        await page.waitForFunction(()=>Number(document.querySelector('#vehicle-status').dataset.speed)>1);
        await page.waitForTimeout(1400);await press('brake');
        await page.waitForFunction(()=>{
          const panel=document.querySelector('#vehicle-status');
          return panel.dataset.braking==='true'&&Number(panel.dataset.speed)===0;
        });
      });
      moved=await pause();await resume();
      if(activeVehicle(moved).x>=1012.8)break;
    }
    assert.ok(activeVehicle(moved).x>=1012.8);
    await interact();const deposited=await saved();
    assert.equal(spool(deposited).state,'waiting');assert.equal(passageBlocked(deposited),2);
    await capture('cleared');await pause();await restore();
    const restored=await pause();
    assert.deepEqual(spool(restored),spool(deposited));assert.equal(passageBlocked(restored),2);
    await resume();await openSquad();await check('#passage-summary',true);
    row.passage={initial:passageBlocked(fixture),after:passageBlocked(restored),reel:spool(restored).id,
      distance:dist(spool(fixture),spool(restored)),status:await text('#passage-summary'),persisted:true};
    await capture('passage');await closeSquad();await pause();
  }
  async function transfer(){
    const fixture=beginWorld(world),v=vehicle(fixture,'loader');
    Object.assign(fixture.player,{x:v.x,y:v.y+1.55});
    await restore(fixture);await board();await interact();
    const crate=s=>s.freight.crates.find(c=>c.id==='A');
    const loaded=await pause();
    assert.equal(crate(loaded).state,'held');
    // Reposition the loaded chassis and its attached crate at the vehicle bay.
    Object.assign(activeVehicle(loaded),{x:1006.5,y:449.7,heading:-Math.PI/2});
    const {carryFreight}=await import('../prototype/world-freight.mjs');
    carryFreight(activeVehicle(loaded),crate(loaded));
    await restore(loaded);
    await capture('bay');await interact();
    const stowed=await saved();
    assert.equal(crate(stowed).state,'apc');
    assert.equal(dist(crate(stowed),vehicle(stowed)),0);
    await pause();await restore();
    const recovered=await pause();
    assert.deepEqual(crate(recovered),crate(stowed));
    await resume();await capture('stowed');await interact();
    const unloaded=await pause();
    assert.equal(crate(unloaded).state,'held');
    assert.equal(unloaded.freight.supplies,0);
    row.transfer={crate:crate(loaded).id,into:crate(stowed).state,persisted:true,unloaded:true};
  }
  async function walk(direction,target){
    await hold(direction,()=>page.waitForFunction(([dir,target])=>{
      const xy=document.querySelector('#telemetry').textContent.match(/(\d+) E\s*\/\s*(\d+) S/);
      if(!xy)return false;
      const x=Number(xy[1]),y=Number(xy[2]);
      return dir==='left'?x<=target:dir==='right'?x>=target:dir==='up'?y<=target:y>=target;
    },[direction,target],{timeout:17000}));
  }
  async function campaign(){
    const prior=await raw(freeKey);
    assert.ok(prior);assert.equal(await raw(careerKey),null);
    if(standalone)await enter(careerEntry);
    else{
      await page.goto(origin+'/prototype/accueil.html?menu=1');
      await by('#main-career').waitFor();
      await check('#main-career',true);await capture('menu');
      await input('#main-career');await page.waitForURL(careerEntry);
    }
    await by('#career-panel[open]').waitFor();await check('#career-panel');
    await checkPrimary('#career-launch');await capture('opt-in');
    assert.equal(await raw(careerKey),null,'opening the briefing must not opt in');
    key=careerKey;
    await input('#career-launch');await by('#career-panel').waitFor({state:'hidden'});await ready();
    assert.equal((await saved()).career.stage,0);
    assert.equal(await raw(freeKey),prior,'campaign launch changed exploration');
    await interact();assert.ok(member(await saved()).recruited);
    await openSquad();
    await check('#civilian-summary',true);
    assert.equal(await by('[data-route="civilian-mina"]').count(),1);
    assert.equal(await by('[data-route="shelter"]').count(),1);
    await choose('#civilian-guide');await by('#squad-panel').waitFor({state:'hidden'});
    assert.match(await text('#objective'),/Balise de Mina/i);
    await hud('beacon');await capture('beacon-guide');
    await walk('right',1016);
    await capture('beacon');await interact();
    const located=await saved();assert.equal(civilian(located).state,'located');
    assert.match(await text('#objective'),/Secourir Mina/i);
    await walk('right',1031);
    await interact();const escort=await pause();
    assert.equal(civilian(escort).state,'escorted');
    assert.equal(escort.career.stage,0);
    // Reload a live campaign through its own entry, preserving both independent saves.
    await enter(careerEntry);
    assert.equal(await by('#career-panel').isVisible(),false);
    assert.equal(civilian(await saved()).state,'escorted');
    assert.match(await text('#objective'),/abri/i);
    await openSquad();await choose('#civilian-guide');
    await by('#squad-panel').waitFor({state:'hidden'});
    assert.equal(await by('#waypoint').inputValue(),'rescue');
    await capture('escort');await hud('escort');
    await walk('up',434);await walk('left',1021);
    await page.waitForFunction(()=>/Évacuer/i.test(document.querySelector('#prompt').textContent));
    await capture('shelter');await interact();
    const safe=await saved();
    assert.equal(civilian(safe).state,'evacuated');
    assert.equal(safe.civilians.find(c=>c.id==='ivo').state,'missing');
    assert.equal(await by('#waypoint').inputValue(),'next');
    assert.match(await text('#objective'),/extraire/i);
    await hud('safe');await capture('safe');
    // Keep the team west of the loader while returning to the departure pad.
    await walk('left',world.extraction.x);await walk('down',world.extraction.y);
    await page.waitForFunction(()=>/Extraire/i.test(document.querySelector('#prompt').textContent));
    await capture('return');await interact();
    await by('#field-pause[open]').waitFor();
    const complete=await saved('complete');
    assert.equal(complete.career.stage,0);assert.ok(dist(complete.player,world.extraction)<=2.8);
    await checkPrimary('#career-review');
    assert.ok(await by('#base-review').isHidden(),'No return to base after extraction');
    await capture('debrief');await input('#career-review');
    await checkPrimary('#career-advance');await capture('promotion');await input('#career-advance');
    await by('#career-panel').waitFor({state:'hidden'});await ready();
    const next=await saved(),c=next.career;
    assert.equal(c.stage,1);assert.equal(c.sorties,1);assert.equal(c.safe,1);assert.equal(c.kits,1);
    assert.equal(c.roster.marine.xp,70);assert.equal(c.history[0].home,1);assert.equal(c.history[0].won,true);
    assert.equal(civilian(next).state,'evacuated');assert.equal(member(next).recruited,false);
    await openSquad();await choose('#career-open');
    await by('#career-panel[open]').waitFor();
    await choose('#career-marine-survivor');await choose('#career-cancel');
    assert.equal((await saved()).career.roster.marine.specialty,'');
    await choose('#career-marine-veteran');await checkPrimary('#career-confirm');
    assert.equal((await saved()).career.roster.marine.specialty,'');
    await capture('specialty');await input('#career-confirm');
    const trained=await saved();
    assert.equal(trained.career.roster.marine.specialty,'veteran');
    assert.equal(await raw(freeKey),prior,'free exploration changed during campaign');
    row.campaign={optIn:true,reloadedDuringEscort:true,resumedMissionGuidance:true,explorationIntact:true,
      steps:['missing','located','escorted','evacuated'],playerAtBeacon:located.player,playerAtRescue:escort.player,
      playerAtShelter:safe.player,playerAtExtraction:complete.player,log:c.history[0],stage:c.stage,
      safe:c.safe,kits:c.kits,cancelledFirstChoice:true,marine:trained.career.roster.marine};
  }
  try{
    await enter(entry);
    await assignments();console.error(mode,width,'individual orders, map, rally PASS');
    await maintenance();console.error(mode,width,'repairs, refuel, wear PASS');
    await passage();await transfer();console.error(mode,width,'obstacles and cargo PASS');
    await campaign();console.error(mode,width,'rescue, campaign, promotion PASS');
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
    for(const screen of screens)await run(browser,...screen);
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
