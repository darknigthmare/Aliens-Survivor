// node scripts/test_solo_v136.cjs http://127.0.0.1:8765 /usr/bin/chromium [--offline] [1440|390|844]
// Serve dist/ after build_web.py and (if applicable) build_standalone.py.
// Browser saves are confined to disposable contexts. JSON on stdout and PNGs in /tmp.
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
const entry=origin+html+'?monde=hadley',key='aliens-survivor-expedition-1-hadley';
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const report={version:'1.36',startedAt:new Date().toISOString(),mode,entry,
  command:'node scripts/test_solo_v136.cjs '+origin+' '+process.argv.slice(3).join(' '),
  method:[
    'Hadley free exploration in a fresh browser context. Recruitment, squad commands, walking, vehicle controls and cargo are exercised through the UI. Further recruitment checks in Fiorina 161 and Planet 4.',
    'A saved squad is positioned near the dropship with one member down. A second checkpoint positions the same squad by the Power Loader. The care check places an injured player at the dock with 50 HP and medic aid on cooldown. No rescue, boarding, freight state or delivery is injected.',
    'Accelerator and brake are held simultaneously using keyboard events or two emulated touch points. Travel and saved states are read from the live HUD and the production save decoder.',
    standalone?'Each packaged HTML session starts with one HTTP request then goes offline. Return through the world selector exercises restore. No direct file:// test.':'Desktop and mobile web include full page reloads. Served modules are checked against local SHA-256 digests.',
    'Headless Chromium, emulated touch and a synthetic standard controller sample on desktop. No hardware or human playtest, performance benchmark or artistic approval.'
  ],screens:[],hashes:{},errors:[]};
async function checkBuild(browser){
  const files=standalone?[html]:['accueil.html','accueil.mjs','expedition.html','expedition-hud.css','world-view.mjs','world-engine.mjs','world-hadley.mjs',
    'expedition-pad.mjs','expedition-briefing.mjs','world-loader-art.mjs','world-team-art.mjs','world-freight-art.mjs',
    'world-horde.mjs','world-sites.mjs','field-audio.mjs','mobility-audio.mjs',
    'world-vehicles.mjs','world-render.mjs','world-squad.mjs','world-freight.mjs'].map(x=>'/prototype/'+x);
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
  const {activeVehicle,decodeWorld,encodeWorld}=await import('../prototype/world-engine.mjs');
  const touch=width<900;
  const row={viewport:[width,height],controls:touch?'touch':'keyboard and mouse',captures:[],requests:0,layout:{},vehicles:[]};
  report.screens.push(row);
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,reducedMotion:touch?'reduce':'no-preference'});
  const page=await context.newPage();
  page.setDefaultTimeout(12000);
  page.on('pageerror',err=>report.errors.push(err.message));
  page.on('request',req=>{
    if(!/^https?:/.test(req.url()))return;
    row.requests++;
    if(standalone&&req.url()!==entry)report.errors.push('External resource '+req.url());
  });
  page.on('response',res=>{if(res.status()>=400&&!res.url().endsWith('favicon.ico'))report.errors.push(res.status()+' '+res.url());});
  page.on('requestfailed',req=>{if(!req.url().endsWith('favicon.ico'))report.errors.push(req.url()+' '+req.failure()?.errorText);});
  const by=selector=>page.locator(selector);
  const input=selector=>touch?by(selector).tap():by(selector).click();
  const act=name=>touch?input('[data-act="'+name+'"]'):page.keyboard.press({interact:'e',board:'v',fly:'f'}[name]);
  const interact=()=>act('interact'),board=()=>act('board'),fly=()=>act('fly');
  const openSquad=()=>touch?input('#squad'):page.keyboard.press('r');
  const resume=()=>input('#resume');
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const crew=s=>s.squad.members;
  const aboard=s=>crew(s).filter(m=>m.aboard).length;
  const recruited=s=>crew(s).filter(m=>m.recruited).length;
  const getText=selector=>by(selector).textContent();
  async function check(selector,{scroll=false}={}){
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
  async function capture(label){
    await frames(page);
    const path='/tmp/solo-v136-'+mode+'-'+width+'x'+height+'-'+label+'.png';
    await page.screenshot({path});
    row.captures.push(path);
  }
  async function saved(){
    const raw=await page.evaluate(k=>localStorage.getItem(k),key);
    const s=decodeWorld(raw,world);
    assert.ok(s,'browser wrote an invalid Hadley save');
    assert.equal(s.result,'playing');
    return s;
  }
  async function pause(){
    await input('#pause');await input('#save');
    await check('#field-pause');
    assert.match(await getText('#pause-feedback'),/sauvegardée/i);
    return saved();
  }
  async function restore(fixture){
    // Editing an inactive slot avoids the game's cross-tab conflict protection
    // and exercises the same production decoder on both types of build.
    if(!fixture&&!standalone)await page.reload();
    else{
      await page.selectOption('#world-select','auriga');
      await frames(page);
      assert.equal(await by('#squad').isVisible(),false);
      await input('#pause');
      if(fixture){
        const encoded=encodeWorld(fixture);
        assert.ok(decodeWorld(encoded,world),'fixture rejected by decoder');
        await page.evaluate(([key,raw])=>localStorage.setItem(key,raw),[key,encoded]);
      }
      await page.selectOption('#world-select',world.id);
    }
    await by('.field:not([inert])').waitFor();
    assert.equal(await by('#world-select').inputValue(),world.id);
    await by('#field-pause').waitFor({state:'hidden'});
    await frames(page);
  }
  async function command(type,id){
    const selector='[data-'+type+'="'+id+'"]';
    await check(selector,{scroll:true});
    await input(selector);
    assert.equal(await by(selector).getAttribute('aria-pressed'),'true');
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
  function positionSquad(joined,kind){
    const s=structuredClone(joined),v=s.vehicles.find(v=>v.kind===kind);
    const origin={x:v.x,y:v.y+(kind==='dropship'?6.1:1.55)};
    Object.assign(s.player,origin);
    crew(s).forEach((m,i)=>Object.assign(m,{x:origin.x+i-1,y:origin.y+1,moving:false}));
    return s;
  }
  async function hud(label){
    const geometry=await page.evaluate(()=>{
      const controls=['#map','#pause','#squad','#vehicle-status','.objective','.field-status','.instruments',
        '.dpad','.touch-actions','#prompt','#toast'];
      const boxes=controls.flatMap(id=>{
        const el=document.querySelector(id);
        if(!el||!el.getClientRects().length||getComputedStyle(el).opacity==='0')return [];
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
    row.hud??={};row.hud[label]=geometry;
    assert.deepEqual(geometry.clipped,[],label+' clipped');
    assert.deepEqual(geometry.overlaps,[],label+' HUD overlap '+JSON.stringify(geometry.overlaps));
  }
  async function recruit(){
    await check('#squad');await hud('start');await capture('recruit');
    await interact();assert.equal(recruited(await saved()),1);
    await openSquad();await by('#squad-panel').waitFor();
    await check('#squad-panel');await check('#squad-near',{scroll:true});
    await input('#squad-near');await input('#squad-near');
    const frozen=(await saved()).tick;
    await check('#squad-summary',{scroll:true});await capture('squad');
    for(const id of ['hold','cover','retreat','follow'])await command('order',id);
    for(const id of ['line','file','triangle'])await command('formation',id);
    await command('order','hold');await capture('formation');
    assert.equal((await saved()).tick,frozen,'squad orders must not advance simulation');
    if(touch)await input('#squad-close');else await page.keyboard.press('Escape');
    await by('#squad-panel').waitFor({state:'hidden'});
    const joined=await pause();
    assert.equal(recruited(joined),3);
    assert.deepEqual(crew(joined).map(m=>m.role).sort(),['marine','medic','scout']);
    assert.equal(joined.squad.formation,'triangle');assert.equal(joined.squad.order,'hold');
    await check('#expedition-logistics',{scroll:true});await capture('logistics');
    await restore();const restored=await pause();
    assert.equal(restored.squad.formation,'triangle');assert.equal(restored.squad.order,'hold');
    assert.equal(recruited(restored),3);await resume();
    // Hold should keep the three teammates on the ground even when the player boards.
    await board();const alone=await saved();
    assert.equal(activeVehicle(alone)?.kind,'apc');assert.equal(aboard(alone),0);
    await board();assert.equal((await saved()).seat,-1);
    await openSquad();await command('order','follow');await input('#squad-close');
    await by('#squad-panel').waitFor({state:'hidden'});
    const apc=world.vehicles.find(v=>v.kind==='apc');
    await hold('right',()=>page.waitForFunction(x=>parseInt(document.querySelector('#telemetry').textContent,10)>=x,apc.x+6));
    await frames(page,12);await capture('follow');
    const followed=await pause();
    assert.equal(followed.squad.order,'follow');assert.ok(followed.player.x>apc.x+4);
    const distances=crew(followed).map((m,i)=>dist(m,crew(joined)[i]));
    assert.ok(distances.every(d=>d>0.5),'all three teammates must move');
    await resume();
    await hold('left',()=>page.waitForFunction(x=>parseInt(document.querySelector('#telemetry').textContent,10)<=x,apc.x+1));
    await frames(page,10);
    row.squad={roles:crew(joined).map(m=>m.role),orders:['hold','cover','retreat','follow'],formations:['line','file','triangle'],
      panelFrozen:true,savedWithHold:true,stayedBehindWhenOrdered:true,followedMetres:distances};
    return joined;
  }
  async function drive(kind,loaded=false){
    await check('#vehicle-status');
    await hud(kind);
    let speed,remaining;
    await hold('up',async press=>{
      await page.waitForFunction(()=>Number(document.querySelector('#vehicle-status').dataset.speed)>1);
      if(loaded){
        await page.waitForFunction(()=>{
          const m=document.querySelector('#bearing').dataset.metres;
          return !!m&&Number(m)<=1.8;
        },null,{timeout:26000});
        remaining=Number(await by('#bearing').getAttribute('data-metres'));
      }
      speed=Number(await by('#vehicle-status').getAttribute('data-speed'));
      assert.ok(speed>0);
      await press('brake');
      await page.waitForFunction(()=>{
        const panel=document.querySelector('#vehicle-status');
        return panel.dataset.braking==='true'&&Number(panel.dataset.speed)===0;
      });
      await capture(kind+'-brake');
      assert.equal(Number(await by('#vehicle-status').getAttribute('data-speed')),0);
    });
    const halted=await pause(),v=activeVehicle(halted);
    assert.equal(v.kind,kind);assert.equal(v.speed,0);
    assert.ok(v.x>world.vehicles.find(def=>def.kind===kind).x);
    row.vehicles.push({kind,speedBeforeBrake:speed,distanceToDockBeforeBrake:remaining,stoppedWithThrottle:true,
      stoppedAt:[v.x,v.y],airborne:v.airborne,aboard:aboard(halted)});
    return halted;
  }
  async function padSample(){
    await page.evaluate(()=>{
      const buttons=Array.from({length:16},()=>({pressed:false}));
      const pad={index:0,connected:true,mapping:'standard',buttons,axes:[0,0,0,0]};
      Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]});
    });
    const pad=async (button,pressed)=>{
      await page.evaluate(([i,state])=>navigator.getGamepads()[0].buttons[i].pressed=state,[button,pressed]);
      await frames(page);
    };
    await frames(page);
    await pad(4,true);await pad(4,false);
    await by('#squad-panel').waitFor();
    assert.equal(await by('#squad-members button:disabled').count(),3);
    await pad(1,true);await pad(1,false);
    await by('#squad-panel').waitFor({state:'hidden'});
    // The HUD samples the brake state every 150 ms, independently of frame rate.
    await pad(5,true);
    await by('#vehicle-status[data-braking="true"]').waitFor({timeout:1500});
    await pad(5,false);
    await by('#vehicle-status[data-braking="false"]').waitFor({timeout:1500});
    await page.evaluate(()=>{delete navigator.getGamepads;});
    row.syntheticController={openLB:true,closeB:true,brakeRB:true};
  }
  async function apcRide(){
    await board();await frames(page);
    const loaded=await saved();
    assert.equal(activeVehicle(loaded)?.kind,'apc');
    assert.equal(aboard(loaded),3);await capture('apc');
    if(!touch)await padSample();
    const stopped=await drive('apc');assert.equal(aboard(stopped),3);
    await restore();const restored=await pause();
    assert.equal(aboard(restored),3);assert.equal(activeVehicle(restored)?.kind,'apc');
    await resume();await board();const outside=await saved();
    assert.equal(outside.seat,-1);assert.equal(aboard(outside),0);
    await capture('unboard');await pause();
  }
  async function airlift(joined){
    const fixture=positionSquad(joined,'dropship');
    crew(fixture)[0].hp=0;
    await restore(fixture);await capture('rescue');
    await interact();const recovered=await saved();
    assert.ok(crew(recovered)[0].hp>0);
    row.squad.recoveredHp=crew(recovered)[0].hp;
    await openSquad();await command('order','follow');await input('#squad-close');
    await board();const loaded=await saved();
    assert.equal(activeVehicle(loaded)?.kind,'dropship');assert.equal(aboard(loaded),3);
    await fly();assert.equal(activeVehicle(await saved()).airborne,true);
    await board();assert.equal(activeVehicle(await saved())?.airborne,true,'airborne exit must be blocked');
    await capture('airborne');const stopped=await drive('dropship');
    assert.equal(aboard(stopped),3);
    await restore();await fly();
    assert.equal(activeVehicle(await saved()).airborne,false);
    await board();const outside=await pause();
    assert.equal(outside.seat,-1);assert.equal(aboard(outside),0);
    row.squad.airborneExitBlocked=true;
  }
  async function freight(joined){
    const fixture=positionSquad(joined,'loader');
    await restore(fixture);
    await openSquad();await command('order','follow');await input('#squad-close');
    await board();const empty=await saved();
    assert.equal(activeVehicle(empty)?.kind,'loader');assert.equal(aboard(empty),0);
    assert.equal(await by('[data-act="fly"]').isVisible(),false);
    assert.equal(await by('[data-hold="fire"]').isVisible(),false);
    await capture('loader');await interact();
    assert.equal((await saved()).freight.crates[0].state,'held');
    await interact();assert.equal((await saved()).freight.crates[0].state,'waiting');
    await interact();
    const carried=await pause();
    const crate=s=>s.freight.crates.find(c=>c.id==='A');
    assert.equal(crate(carried).state,'held');assert.equal(carried.freight.supplies,0);
    await restore();const restored=await pause();
    assert.equal(crate(restored).state,'held');assert.equal(activeVehicle(restored)?.kind,'loader');
    await resume();await capture('carrying');
    const docked=await drive('loader',true),vehicle=activeVehicle(docked);
    const distance=dist(vehicle,world.freight.dock);
    assert.ok(distance<=3);assert.equal(crate(docked).state,'held');assert.equal(aboard(docked),0);
    const escortDistances=crew(docked).map(m=>dist(m,vehicle));
    assert.ok(escortDistances.every(d=>d>1.5),'escort should not overlap the single-seat vehicle');
    assert.equal(new Set(crew(docked).map(m=>m.x+','+m.y)).size,3);
    await resume();await interact();const delivered=await saved();
    assert.equal(crate(delivered).state,'delivered');
    assert.equal(delivered.freight.crates.find(c=>c.id==='B').state,'waiting');
    assert.ok(delivered.freight.supplies>0);await capture('delivered');
    await openSquad();await check('#cargo-summary',{scroll:true});await capture('cargo');
    assert.equal(await by('[data-route="crate-A"]').count(),0);
    await input('[data-route="crate-B"]');
    assert.match(await getText('#objective'),/Caisse de fret B/i);
    await pause();await restore();
    const after=await pause();
    assert.deepEqual(after.freight,delivered.freight);
    assert.deepEqual(after.checked,joined.checked,'freight must not skip exploration objectives');
    row.freight={droppedAndRecovered:true,heldAcrossLoad:true,routeToRemainingCrate:true,escortDistances,
      distanceAtDelivery:distance,travelMetres:vehicle.x-activeVehicle(empty).x,
      delivered:crate(after).id,supplies:after.freight.supplies,persisted:true,unrelatedObjectivesUnchanged:true};
    await resume();await board();await pause();
    const injured=await saved();assert.equal(injured.seat,-1);
    // Keep the medic's passive aid from masking the amount supplied by the dock.
    injured.hp=50;crew(injured).find(m=>m.role==='medic').aid=18;
    Object.assign(injured.player,{x:world.freight.dock.x,y:world.freight.dock.y});
    await restore(injured);await interact();
    const treated=await pause();
    assert.equal(treated.hp,85);assert.equal(treated.freight.supplies,0);
    row.freight.healing=treated.hp-injured.hp;
  }
  async function otherSites(){
    row.otherSites=[];
    for(const [id,kind] of [['fury161','apc'],['planet4','dropship']]){
      await page.selectOption('#world-select',id);await frames(page);
      assert.equal(await by('#world-select').inputValue(),id);
      await by('#squad').waitFor();
      await interact();await openSquad();
      await by('#squad-panel').waitFor();
      assert.match(await getText('#squad-summary'),/1\/3/);
      assert.equal(await by('#cargo-summary').isVisible(),false);
      assert.equal(await by('[data-route="'+kind+'"]').count(),1);
      assert.equal(await by('[data-route="loader"]').count(),0);
      await input('#squad-close');await capture(id);await input('#pause');
      row.otherSites.push({id,kind,recruited:1,cargoVisible:false});
    }
  }
  try{
    if(standalone){
      await page.goto(entry);
      await context.setOffline(true);
      assert.equal(await page.evaluate(()=>navigator.onLine),false);
    }else{
      await page.goto(origin+'/prototype/accueil.html?menu=1');
      await by('#main-solo').waitFor();
      await check('#main-solo',{scroll:true});await capture('menu');
      await input('#main-solo');await page.waitForURL(entry);
    }
    await by('.field:not([inert])').waitFor();await frames(page);
    const joined=await recruit();
    console.error(mode,width,'squad orders and follow PASS');
    await apcRide();await airlift(joined);
    console.error(mode,width,'vehicles, passengers and rescue PASS');
    await freight(joined);await otherSites();
    if(standalone)assert.equal(row.requests,1);
    row.status='PASS';console.error(mode,width,'freight PASS');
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
